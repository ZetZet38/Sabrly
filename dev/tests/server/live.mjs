// Prüft den echten Dienst bei Cloudflare mit einem Wegwerfkonto (wird am Ende gelöscht). Nicht Teil von test.sh.
// Aufruf: node dev/tests/server/live.mjs   (Adresse aus config.js; hinter einem Proxy: NODE_USE_ENV_PROXY=1)
import { readFileSync } from 'node:fs'; import crypto from 'node:crypto'; import { geraet, zu } from './umgebung.mjs';
const C = readFileSync(new URL('../../../config.js', import.meta.url), 'utf8'), wert = k => new RegExp(k + '\\s*[:=]\\s*"([^"]+)"').exec(C)?.[1], U = wert('PUSH_URL'), KEY = wert('apiKey'), HER = 'https://zetzet38.github.io'; if (!U) { console.log('PUSH_URL in config.js ist leer'); process.exit(1); }
let ok = 0, bad = 0; const T = (n, c, x) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c || x === undefined ? '' : ' :: ' + JSON.stringify(x))); };
const ruf = async (p, b, tok, her = HER) => { const r = await fetch(U + p, { method: b ? 'POST' : 'GET', headers: { ...(her ? { Origin: her } : {}), ...(tok ? { Authorization: 'Bearer ' + tok } : {}), ...(b ? { 'Content-Type': 'application/json' } : {}) }, body: b ? JSON.stringify(b) : undefined, signal: AbortSignal.timeout(12000) }), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} return { st: r.status, j, cors: r.headers.get('access-control-allow-origin'), t: j ? '' : t.slice(0, 200) }; };
const konto = async (was, b) => (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${was}?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).json(), z = () => crypto.randomBytes(15).toString('base64url');
let tok = null;
try {
  let r = await ruf('/'), r2 = await ruf('/'); T('antwortet mit seinem Schlüssel', r.st === 200 && Buffer.from(r.j?.k || '', 'base64url').length === 65, r); T('immer derselbe Schlüssel', r.j?.k === r2.j?.k); T('erlaubt nur Sabrly', r.cors === HER && (await ruf('/', null, null, 'https://example.com')).st === 403, r.cors);
  const k = await konto('signUp', { email: `w-live-${z().toLowerCase().replace(/[^a-z0-9]/g, '')}@widget.sabrly.invalid`, password: z() + z(), returnSecureToken: true }); tok = k.idToken; T('Wegwerfkonto', !!tok, k.error?.message);
  const g = geraet(), S = z(), E = (ms, txt, o = {}) => ({ h: z(), i: z(), t: Date.now() + ms, l: 60, g: z(), ...o, c: { test: zu(g, txt) } }), plan = p => ({ g: { test: g.e }, s: S, p });
  T('ohne Anmeldung abgelehnt', (await ruf('/plan', plan([]))).st === 401); T('falsches Token abgelehnt', (await ruf('/plan', plan([]), tok.slice(0, -8) + 'AAAAAAAA')).st === 401);
  const a = E(36e5, 'eins'), b = E(72e5, 'zwei'); let p = await ruf('/plan', plan([a, b]), tok); T('nimmt den Plan', p.st === 200 && p.j.n === 2, p); const { c, ...ohne } = a; p = await ruf('/plan', plan([ohne]), tok); T('kennt den Text noch', p.st === 200 && p.j.n === 1, p);
  T('fragt Fehlendes nach', (await ruf('/plan', plan([{ ...ohne, h: z(), i: z() }]), tok)).st === 409); T('Widgets dürfen stummschalten', (await ruf('/still', { k: p.j.k, i: [a.g] }, null, null)).st === 200); T('aber nur mit Zugang', (await ruf('/still', { k: p.j.k.slice(0, -3) + 'xyz', i: [a.g] }, null, null)).st === 403);
  // Ein Gerät, das es nicht gibt: Apple muss antworten und darf den Ausweis nicht ablehnen (401/403)
  p = await ruf('/jetzt', { g: { test: g.e }, p: [E(0, 'Probe')] }, tok); T('erreicht Apple, der Ausweis gilt', p.st === 200 && p.j.r.test >= 400 && ![401, 403].includes(p.j.r.test), p); console.log('   Antwort von Apple für ein erfundenes Gerät:', p.j?.r?.test);
  const q = { g: { test: g.e }, p: [E(9e4, 'Pause vorbei')] }; p = await ruf('/pause', q, tok); T('nimmt das Pausenende', p.st === 200 && p.j.n === 1, p); p = await ruf('/pause', { ...q, p: [] }, tok); T('und vergisst es wieder', p.st === 200 && p.j.n === 0, p); T('Pausenende nur mit Anmeldung', (await ruf('/pause', q)).st === 401);
  T('löscht alles', (await ruf('/aus', {}, tok)).st === 200); T('danach kein Zugang mehr', (await ruf('/still', { k: 'f'.repeat(64) + '.' + S, i: [a.g] }, null, null)).st === 403);
} catch (e) { T('Ablauf', false, String(e.stack).slice(0, 300) + ' ' + (e.cause || '')); }
if (tok) { await ruf('/aus', {}, tok).catch(() => {}); const d = await konto('delete', { idToken: tok }); T('Wegwerfkonto gelöscht', !d.error, d.error); }
console.log(`ALL ${ok + bad} FAIL ${bad}`); process.exit(bad ? 1 : 0);
