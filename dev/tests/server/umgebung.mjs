// Der Mitteilungs-Dienst in Cloudflares echter Laufzeit (workerd, über Miniflare), nur Google und Apple sind nachgebaut.
// Damit laufen Wecker, Speicher und Verschlüsselung genau wie später im Betrieb.
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { readFileSync } from 'node:fs'; import path from 'node:path';
const req = createRequire(import.meta.url), { Miniflare, Response, convertV4MiniflareOptions } = req('miniflare'), ece = req('http_ece');
import crypto from 'node:crypto';
const WURZEL = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const KONF = JSON.parse(readFileSync(path.join(WURZEL, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const b = x => Buffer.from(x).toString('base64url');
// Google: ein eigenes Schlüsselpaar, mit dem die Test-Anmeldungen unterschrieben sind
const RSA = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), KID = 'test1';
export function token(uid, x = {}, kopf = {}) {
  const now = Math.floor(Date.now() / 1000), h = b(JSON.stringify({ alg: 'RS256', kid: KID, typ: 'JWT', ...kopf })), p = b(JSON.stringify({ iss: 'https://securetoken.google.com/' + KONF.vars.PROJEKT, aud: KONF.vars.PROJEKT, sub: uid, iat: now - 5, exp: now + 3600, email: 'geheim@test.de', ...x }));
  return h + '.' + p + '.' + crypto.sign('RSA-SHA256', Buffer.from(h + '.' + p), RSA.privateKey).toString('base64url');
}
// Ein Gerät mit eigenen Schlüsseln, wie es der Browser beim Einschalten anlegt
let nr = 0;
export function geraet(dienst = 'web.push.apple.com') { const e = crypto.createECDH('prime256v1'); e.generateKeys(); const a = crypto.randomBytes(16);
  return { ecdh: e, a, e: `https://${dienst}/g${++nr}-${crypto.randomBytes(6).toString('hex')}`, p256dh: b(e.getPublicKey()), auth: b(a) }; }
export const auf = (g, body) => ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: g.ecdh, authSecret: g.a }).toString();
export const zu = (g, txt) => { const e = crypto.createECDH('prime256v1'); e.generateKeys(); return b(ece.encrypt(Buffer.from(txt), { version: 'aes128gcm', privateKey: e, dh: g.p256dh, authSecret: g.a, salt: crypto.randomBytes(16) })); };

export async function dienst({ port, vars } = {}) {
  const P = { post: [], google: 0, status: () => 201, fremd: [] }; // was bei Apple ankommt
  const mf = new Miniflare(convertV4MiniflareOptions({
    rootPath: WURZEL, modules: [{ type: 'ESModule', path: KONF.main, contents: readFileSync(path.join(WURZEL, KONF.main), 'utf8') }], compatibilityDate: KONF.compatibility_date, bindings: { ...KONF.vars, ...vars }, ...(port !== undefined ? { port, host: '127.0.0.1' } : {}),
    durableObjects: Object.fromEntries(KONF.durable_objects.bindings.map(d => [d.name, { className: d.class_name, useSQLite: KONF.migrations.some(m => (m.new_sqlite_classes || []).includes(d.class_name)) }])),
    outboundService: async r => {
      const u = new URL(r.url);
      if (u.hostname === 'www.googleapis.com') { P.google++; return new Response(JSON.stringify({ keys: [{ ...RSA.publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' }] }), { headers: { 'cache-control': 'public, max-age=20000' } }); }
      if (/push|fcm|notify/.test(u.hostname)) { const x = { url: r.url, h: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()), am: Date.now() }; P.post.push(x); return new Response('', { status: await P.status(x) }); }
      P.fremd.push(r.url); return new Response('', { status: 599 });
    },
  }));
  await mf.ready;
  P.ruf = async (pfad, body, { tok, her = KONF.vars.HERKUNFT, m = body === undefined ? 'GET' : 'POST', roh } = {}) => {
    const los = () => mf.dispatchFetch('https://sabrly.test' + pfad, { method: m, headers: { ...(her ? { Origin: her } : {}), ...(tok ? { Authorization: 'Bearer ' + tok } : {}), 'Content-Type': 'application/json' }, body: body === undefined ? undefined : roh ? body : JSON.stringify(body) });
    const r = await los().catch(async () => { await warte(100); return los(); }); // Nach „zu groß“ schließt workerd die Leitung, ohne alles zu lesen: Unter Last trifft das den nächsten Aufruf
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} return { st: r.status, j, h: r.headers };
  };
  P.mf = mf; P.ende = () => mf.dispose(); return P;
}
export const warte = ms => new Promise(r => setTimeout(r, ms));
export async function bis(f, ms = 6000) { const e = Date.now() + ms; while (Date.now() < e) { const x = await f(); if (x) return x; await warte(25); } return null; }
