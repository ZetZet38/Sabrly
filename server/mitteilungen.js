/* Sabrly – Mitteilungen (Cloudflare Worker, kostenloser Tarif)

   Die App rechnet selbst aus, wann welche Mitteilung kommt, verschlüsselt den Text auf dem Handy und legt den Plan hier ab.
   Hier liegt je Konto nur: Adressen der Geräte (von Apple bzw. dem Browser vergeben), Zeitpunkte und verschlüsselte Texte.
   Was darin steht, kann der Dienst nicht lesen. Zur richtigen Zeit gibt er es weiter, danach zählt der Eintrag als erledigt.

   Ein Konto = ein „Durable Object“ mit eigenem Speicher und Wecker: Er wacht nur auf, wenn etwas fällig ist.
   Der Schlüssel, mit dem sich der Dienst bei Apple ausweist (VAPID), entsteht beim ersten Aufruf hier und verlässt diesen Speicher nie.

   GET  /        {k: öffentlicher Schlüssel}
   POST /plan    {g:{Gerät: Adresse}, s: Kennwort zum Stummschalten, p:[{h: Prüfwert, i: Kennung, t: Zeit in ms, l: Gültigkeit in s, o?: Gruppe, c?:{Gerät: Text}}],
                  w?: 1 = Eingang der Claude-Widgets nicht gelesen, v?: Stand, den dieses Gerät kennt, neu?: 1 = hier hat sich etwas geändert}
                 Texte, die der Dienst schon hat, lässt die App weg. Fehlt ihm einer: 409 {fehlt:[h]}. Hat ein anderes Gerät den neueren Plan: {alt: 1}, nichts passiert.
                 Sonst {n, am: Stand, k: Zugang zum Stummschalten, tot:[abgemeldete Geräte], fremd?:[Geräte mit unbekanntem Push-Dienst]}
   POST /jetzt   {g, p:[ein Eintrag]} sofort senden (Probe), {r:{Gerät: Status}}
   POST /pause   {g, p:[ein Eintrag] oder []} Ende der Pause im Training: liegt neben dem Plan, ersetzt die vorige, leer = löschen
   POST /aus     alles zu diesem Konto löschen
   POST /still   {k: Zugang, i:[Kennungen], an?: 1 = wieder erlauben, a?: 1 = von Sabrly beim Schließen}  – ohne Anmeldung, kann nur stummschalten
   /plan, /jetzt, /pause und /aus brauchen die Firebase-Anmeldung der App (Authorization: Bearer …). */
import { DurableObject } from 'cloudflare:workers';

const MIN = 60e3, TAG = 864e5, SPAET = 15 * MIN, ALT = 60 * TAG;
const NOCH = [10e3, 30e3, 2 * MIN, 5 * MIN, 7 * MIN]; // Fehler bei Apple: so lange bis zum nächsten Versuch, zusammen eine knappe Viertelstunde. Ohne Antwort nur dreimal, da kann es schon angekommen sein.
const MAXG = 8, MAXP = 500, MAXC = 4200, MAXB = 1.5e6;
// Nur echte Push-Dienste, sonst ließe sich der Dienst für fremde Aufrufe missbrauchen
const DIENSTE = /^(([a-z0-9-]+\.)*push\.apple\.com|fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const TXT = new TextEncoder(), HEX = /^[0-9a-f]{64}$/, KENN = /^[A-Za-z0-9_-]{1,32}$/;
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ausB64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
class Nein extends Error { constructor(st, m, mehr) { super(m); this.st = st; this.mehr = mehr; } }

/* ---------- Anmeldung: Firebase-Token prüfen (Signatur von Google, gilt eine Stunde) ---------- */
const GOOGLE = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let GK = { bis: 0, am: 0, k: new Map() };
async function googleKey(kid) {
  const now = Date.now();
  if ((now > GK.bis || !GK.k.has(kid)) && now - GK.am > 30e3) {
    const r = await fetch(GOOGLE); if (!r.ok) throw new Nein(503, 'google');
    const k = new Map(); for (const j of (await r.json()).keys || []) k.set(j.kid, await crypto.subtle.importKey('jwk', j, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']));
    GK = { bis: now + (+(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '') || [])[1] || 3600) * 1000, am: now, k };
  }
  return GK.k.get(kid);
}
async function wer(req, env) {
  const m = /^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(req.headers.get('Authorization') || ''); if (!m) throw new Nein(401, 'anmeldung');
  let h, p; try { const f = s => JSON.parse(new TextDecoder().decode(ausB64(s))); h = f(m[1]); p = f(m[2]); } catch (e) {} if (!h || !p) throw new Nein(401, 'anmeldung');
  const jetzt = Date.now() / 1000, key = h.alg === 'RS256' && typeof h.kid === 'string' ? await googleKey(h.kid) : null;
  if (!key || p.aud !== env.PROJEKT || p.iss !== 'https://securetoken.google.com/' + env.PROJEKT || !(p.exp > jetzt - 60) || !(p.iat < jetzt + 300) || typeof p.sub !== 'string' || !p.sub || p.sub.length > 128) throw new Nein(401, 'anmeldung');
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, ausB64(m[3]), TXT.encode(m[1] + '.' + m[2])))) throw new Nein(401, 'anmeldung');
  return p.sub;
}

/* ---------- Eingang ---------- */
async function lesen(req) {
  if (+(req.headers.get('content-length') || 0) > MAXB) throw new Nein(413, 'zu groß');
  const s = await req.text(); if (s.length > MAXB) throw new Nein(413, 'zu groß');
  try { const j = JSON.parse(s); if (j && typeof j === 'object') return j; } catch (e) {} throw new Nein(400, 'inhalt');
}
function geraete(g, fremd = []) {
  const out = {}, L = Object.entries(g && typeof g === 'object' ? g : {}); if (!L.length || L.length > MAXG) throw new Nein(400, 'geräte');
  for (const [k, u] of L) { let x; try { x = new URL(u); } catch (e) {} if (!KENN.test(k) || !x || x.protocol !== 'https:' || x.port || u.length > 1000) throw new Nein(400, 'geräte'); if (DIENSTE.test(x.hostname)) out[k] = u; else fremd.push(k); }
  if (!Object.keys(out).length) throw new Nein(400, 'geräte'); return out;
}
function eintrag(x, g) {
  const c = {}; if (!x || !KENN.test(x.h) || !KENN.test(x.i) || !Number.isFinite(x.t) || (x.o != null && !KENN.test(x.o))) throw new Nein(400, 'plan');
  if (x.c) for (const k of Object.keys(g)) if (typeof x.c[k] === 'string' && x.c[k].length <= MAXC && /^[\w-]+$/.test(x.c[k])) c[k] = x.c[k];
  return { h: x.h, i: x.i, t: Math.round(x.t), l: Math.min(TAG / 1000, Math.max(60, Math.round(+x.l) || 3600)), ...(x.o ? { o: x.o } : {}), ...(x.c ? { c } : {}) };
}
let OFFEN = ''; // der öffentliche Schlüssel ändert sich nie
export default {
  async fetch(req, env) {
    const u = new URL(req.url), her = req.headers.get('Origin'), ok = !her || her === env.HERKUNFT;
    const H = { 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff', ...(her && ok ? { 'Access-Control-Allow-Origin': her } : {}) };
    const antw = (j, st = 200) => Response.json(j, { status: st, headers: H });
    try {
      if (!ok) throw new Nein(403, 'herkunft');
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...H, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' } });
      if (req.method === 'GET' && u.pathname === '/') return antw({ k: OFFEN ||= await env.SCHLUESSEL.get(env.SCHLUESSEL.idFromName('1')).oeffentlich() });
      if (req.method !== 'POST') throw new Nein(404, 'gibt es nicht');
      if (u.pathname === '/still') {
        const b = await lesen(req), m = /^([0-9a-f]{64})\.([\w-]{16,64})$/.exec(b.k || ''); if (!m || !Array.isArray(b.i) || b.i.length > 100 || !b.i.every(x => KENN.test(x))) throw new Nein(400, 'inhalt');
        let id; try { id = env.KONTO.idFromString(m[1]); } catch (e) { throw new Nein(403, 'zugang'); }
        const r = await env.KONTO.get(id).still(m[2], b.i, !!b.an, !!b.a); if (!r) throw new Nein(403, 'zugang'); return antw({ ok: 1 });
      }
      if (!['/plan', '/jetzt', '/pause', '/aus'].includes(u.pathname)) throw new Nein(404, 'gibt es nicht');
      const id = env.KONTO.idFromName(await wer(req, env)), K = env.KONTO.get(id);
      if (u.pathname === '/aus') { await K.aus(); return antw({ ok: 1 }); }
      const b = await lesen(req), fremd = [], g = geraete(b.g, fremd); if (!Array.isArray(b.p) || b.p.length > (u.pathname === '/plan' ? MAXP : 1)) throw new Nein(400, 'plan');
      const p = b.p.map(x => eintrag(x, g));
      if (u.pathname === '/jetzt') { const r = await K.jetzt(g, p[0]); return r ? antw({ r }) : antw({ err: 'zu oft' }, 429); }
      if (u.pathname === '/pause') { if (!(await K.pause(g, p[0] || null))) throw new Nein(429, 'zu oft'); return antw({ n: p.length }); }
      if (!/^[\w-]{16,64}$/.test(b.s || '')) throw new Nein(400, 'inhalt');
      const r = await K.plan(g, b.s, p, { w: !!b.w, v: b.v, neu: !!b.neu, sn: b.sn > 0 ? +b.sn : 0 }); if (r.viel) throw new Nein(429, 'zu oft'); if (r.alt) return antw({ alt: 1 });
      return r.fehlt ? antw({ fehlt: r.fehlt }, 409) : antw({ n: r.n, tot: r.tot, ...(fremd.length ? { fremd } : {}), am: r.am, k: id.toString() + '.' + r.s });
    } catch (e) { if (e instanceof Nein) return antw({ err: e.message }, e.st); return antw({ err: 'fehler' }, 500); }
  },
};

/* ---------- Ausweis gegenüber Apple und den Browsern (VAPID, RFC 8292) ---------- */
export class Schluessel extends DurableObject {
  async #paar() {
    if (this.P) return this.P;
    return (this.Q ||= this.ctx.blockConcurrencyWhile(async () => {
      let j = await this.ctx.storage.get('paar');
      if (!j) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
        j = { privat: await crypto.subtle.exportKey('jwk', p.privateKey), offen: b64u(await crypto.subtle.exportKey('raw', p.publicKey)) }; await this.ctx.storage.put('paar', j); }
      return (this.P = { offen: j.offen, key: await crypto.subtle.importKey('jwk', j.privat, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) });
    }));
  }
  async oeffentlich() { return (await this.#paar()).offen; }
  // Ausweis für einen Push-Dienst, gilt 12 Stunden und wird bis kurz davor wiederverwendet
  async ausweis(aud) {
    this.J ||= {}; const a = this.J[aud], now = Math.floor(Date.now() / 1000); if (a && a.exp - now > 3600) return a;
    const P = await this.#paar(), exp = now + 43200, f = o => b64u(TXT.encode(JSON.stringify(o)));
    const s = f({ typ: 'JWT', alg: 'ES256' }) + '.' + f({ aud, exp, sub: this.env.HERKUNFT });
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, P.key, TXT.encode(s));
    return (this.J[aud] = { exp, h: `vapid t=${s}.${b64u(sig)}, k=${P.offen}` });
  }
}

/* ---------- Ein Konto ----------
   plan  {g:{Gerät: Adresse}, s, am: zuletzt abgelegt, p: Einträge nach Zeit}
   pause {g, x: Eintrag} höchstens eine, wird nach dem Senden gelöscht
   stand {bis: bis hierhin ist alles erledigt, still:{Kennung: 1 = Claude-Widget, 2 = Sabrly}, tot:{Gerät: Adresse}, nach:[noch einmal versuchen]} */
export class Konto extends DurableObject {
  async #laden() { if (!this.L) { const m = await this.ctx.storage.get(['plan', 'stand', 'pause']); this.P = m.get('pause') || null; this.D = m.get('plan') || null; this.T = m.get('stand') || { bis: 0, still: {}, tot: {}, nach: [] }; this.L = 1; } }
  #stand() { return this.ctx.storage.put('stand', this.T); }
  async #wecken() {
    const D = this.D, P = this.P, z = P ? [P.x.t] : [], n = D && D.p.find(x => x.t > this.T.bis);
    if (D) z.push(D.am + ALT, ...this.T.nach.map(x => x.t)); if (n) z.push(n.t); if (!z.length) return;
    await this.ctx.storage.setAlarm(Math.max(Date.now(), Math.min(...z)));
  }
  // Bremse gegen Endlosschleifen: höchstens 60 Pläne je Minute. Jeder Weg zählt für sich, damit z. B. viele Haken das Planen nicht aufhalten.
  #oft(weg, n) { const m = Math.floor(Date.now() / MIN); if (this.Zm !== m) { this.Zm = m; this.Z = {}; } return (this.Z[weg] = (this.Z[weg] || 0) + 1) > n; }

  // w: Die App konnte den Eingang der Claude-Widgets nicht lesen. v, neu: letzter Plan, den dieses Gerät kennt, und ob sich dort seitdem etwas geändert hat (alte Apps schicken beides nicht)
  // sn: seit wann der Zugang s gilt. Ein Gerät mit einem älteren (oder eine alte App ohne sn) ändert ihn nicht und bekommt den gültigen zurück
  async plan(g, s, p, { w, v, neu, sn = 0 } = {}) {
    if (this.#oft('plan', 60)) return { viel: 1 }; await this.#laden();
    const now = Date.now(), T = this.T, alt = new Map((this.D ? this.D.p : []).map(x => [x.h, x.c])), G = Object.keys(g), fehlt = [];
    // Dieses Gerät ist nur aufgewacht, inzwischen hat ein anderes geplant: Dessen Stand ist der neuere und bleibt.
    if (this.D && v !== undefined && !neu && this.D.am !== v && now - this.D.am < 6 * 60 * MIN) return { alt: 1 };
    // Nichts doppelt senden: Was schon dran war, fällt weg. Was gerade eben fällig wurde, während der Plan unterwegs war, kommt noch.
    // Was in diesem Moment gesendet wird (U) oder nach einem Fehler noch einmal drankommt, bleibt liegen, solange die App es noch will.
    const noch = new Set([...T.nach.map(x => x.i), ...(this.U || [])]);
    p = p.filter(x => (x.t > T.bis && x.t > now - 2 * MIN) || noch.has(x.i));
    for (const x of p) { x.c = { ...alt.get(x.h), ...x.c }; for (const k of Object.keys(x.c)) if (!g[k]) delete x.c[k]; if (G.some(k => !x.c[k])) fehlt.push(x.h); }
    if (fehlt.length) return { fehlt };
    for (const k of Object.keys(T.tot)) if (g[k] !== T.tot[k]) delete T.tot[k]; // neu angemeldet oder von der App entfernt
    if (this.D && sn < (this.D.sn || 0)) { s = this.D.s; sn = this.D.sn; }
    this.D = { g, s, sn, am: now, p: p.sort((a, b) => a.t - b.t) }; T.still = w ? Object.fromEntries(Object.entries(T.still).filter(([i, a]) => a === 1 && p.some(x => x.i === i || x.o === i))) : {}; T.nach = T.nach.filter(x => p.some(y => y.i === x.i));
    await this.ctx.storage.put('plan', this.D); await this.#stand(); await this.#wecken();
    return { n: p.length, tot: Object.keys(T.tot), am: now, s };
  }
  async still(s, L, an, a) {
    if (this.#oft('still', 60)) return false; await this.#laden(); if (!this.D || this.D.s !== s) return false;
    for (const i of L) if (an) delete this.T.still[i]; else if (this.D.p.some(x => x.i === i || x.o === i)) this.T.still[i] = a ? 2 : 1; // 2 = von Sabrly selbst, gilt nur bis zum nächsten Plan
    await this.#stand(); return true;
  }
  async jetzt(g, x) { if (this.#oft('jetzt', 20) || !x || !x.c) return null; const r = {}; await Promise.all(Object.keys(g).map(async k => { r[k] = x.c[k] ? await this.#senden(g[k], x.c[k], x) : 0; })); return r; }
  async pause(g, x) {
    if (this.#oft('pause', 60)) return false; await this.#laden(); const now = Date.now();
    this.P = x && x.c && x.t > now - 5e3 && x.t < now + 36e5 ? { g, x } : null; if (this.P) await this.ctx.storage.put('pause', this.P); else await this.ctx.storage.delete('pause');
    await this.#wecken(); return true;
  }
  async aus() { this.L = 0; this.D = this.P = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }

  async alarm() {
    await this.#laden(); const now = Date.now(), D = this.D, T = this.T, P = this.P;
    let pause = null; if (P && P.x.t <= now + 500) { this.P = null; await this.ctx.storage.delete('pause'); if (now - P.x.t < 2 * MIN) pause = Promise.all(Object.keys(P.g).map(k => P.x.c[k] && this.#senden(P.g[k], P.x.c[k], P.x))); }
    if (!D) { await pause; return this.#wecken(); }
    if (now >= D.am + ALT) return this.aus(); // zwei Monate nicht geöffnet: alles vergessen
    const dran = D.p.filter(x => x.t > T.bis && x.t <= now + 500), nach = T.nach.filter(x => x.t <= now + 500); T.nach = T.nach.filter(x => x.t > now + 500);
    for (const x of dran) T.bis = Math.max(T.bis, x.t); await this.#stand(); // zuerst merken, dann senden: lieber einmal zu wenig als doppelt
    const L = []; for (const x of dran) if (now - x.t < SPAET && !T.still[x.i] && !T.still[x.o]) for (const k of Object.keys(D.g)) L.push({ x, k, n: 0 });
    for (const r of nach) { const x = D.p.find(y => y.i === r.i); if (x && !T.still[x.i] && !T.still[x.o]) L.push({ x, k: r.k, n: r.n }); }
    this.U = L.map(r => r.x.i);
    await Promise.all([pause, ...L.map(async ({ x, k, n }) => { if (!D.g[k] || T.tot[k] === D.g[k] || !x.c[k]) return; const st = await this.#senden(D.g[k], x.c[k], x);
      if (st === 404 || st === 410) T.tot[k] = D.g[k]; else if ((st === 429 || st >= 500 || !st) && n < (st ? NOCH.length : 3)) T.nach.push({ i: x.i, k, n: n + 1, t: Date.now() + NOCH[n] }); })]);
    this.U = null; if (!this.D) return; // inzwischen gelöscht
    if (L.length) await this.#stand(); await this.#wecken();
  }
  async #senden(url, c, x) {
    try {
      const a = await this.env.SCHLUESSEL.get(this.env.SCHLUESSEL.idFromName('1')).ausweis(new URL(url).origin);
      const r = await fetch(url, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10e3), body: ausB64(c), headers: { Authorization: a.h, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(x.l), Urgency: 'high', ...(x.o ? { Topic: x.o } : {}) } });
      if (r.body) await r.body.cancel(); return r.status;
    } catch (e) { return 0; }
  }
}
