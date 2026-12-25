// Gemeinsames für die Tests der Claude-Widgets: Firebase-Nachbau, Uhr, Hilfskonto, Auszug, verbundene App
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module'; import { app } from './host.mjs';
export const hier = p => fileURLToPath(new URL(p, import.meta.url)); createRequire(import.meta.url)('../web/fbrest.js');
export const X = globalThis.__rest, F = globalThis.__restFetch, R = [], T = '2027-03-10', Z = '050006301230154518152000', DB = 'projects/sabrly-b38ee/databases/(default)/documents/users/'; // T ist ein Mittwoch
export const ok = (n, c, i = '') => R.push((c ? 'PASS ' : 'FAIL ') + n + (i !== '' && !c ? ' :: ' + (typeof i === 'string' ? i : JSON.stringify(i)) : ''));
export const step = async (n, f) => { try { await f(); } catch (e) { R.push('FAIL ' + n + ' :: ' + e.stack.split('\n').slice(0, 3).join(' ')); } };
export const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const uhr = { jetzt: 0, um(d, h, m = 0) { uhr.jetzt = Date.parse(d + 'T00:00:00Z') + (h * 60 + m - 60) * 6e4; } }; // Berliner Winterzeit
const konto = { email: 'w-vier@widget.sabrly.invalid', password: 'x'.repeat(40), returnSecureToken: true }, H = await F('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=k', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(konto) }).then(r => r.json());
export const ein = () => Object.fromEntries(Object.entries(X.D.get(DB + H.localId + '/data/ein')?.f?.o?.mapValue?.fields || {}).map(([k, v]) => [k, JSON.parse(v.stringValue)]));
export const leeren = () => X.D.set(DB + H.localId + '/data/ein', { f: { o: { mapValue: { fields: {} } } }, t: 'L' + Math.random() });
export const einwerfen = o => X.D.set(DB + H.localId + '/data/ein', { f: { o: { mapValue: { fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: JSON.stringify(v) }])) } } }, t: 'E' + Math.random() });
export const auszug = j => X.D.set(DB + H.localId + '/data/auszug', { f: { j: { stringValue: JSON.stringify(j) } }, t: 'A' + Math.random() });
export const zeiten = ab => { const z = {}; for (let i = -8; i <= 40; i++) z[add(ab, i)] = Z + '|0500'; return z; };
export const alle = ['small', 'medium', 'large', 'extraLarge', 'extraWide'], schirm = ['circular', 'rectangular', 'inline'];
// Der Dienst für Mitteilungen: merkt sich nur, was stummgeschaltet wurde
// stoerung.f(Adresse) gibt [Status, Text] statt der richtigen Antwort, null = keine Störung
export const RUHE = [], stoerung = { f: null }; const mit = async (u, o) => { const s = await stoerung.f?.(String(u)); if (s) return { ok: s[0] < 300, status: s[0], headers: { get: () => null }, text: async () => s[1] }; if (!String(u).startsWith('https://dienst.test')) return F(u, o); if (X.aus) throw new Error('Netz'); RUHE.push([String(u).slice(19), JSON.parse(o.body)]); return { ok: true, status: 200, headers: { get: () => null }, text: async () => '{"ok":1}' }; };
export const oeffnen = async name => { const W = app(hier('../../widgets/out/' + name + '/widget.js'), { fetch: mit, uhr: () => uhr.jetzt }); W.vorher = alle.map(f => W.text(f)); W.store.set('zugang', JSON.stringify({ r: H.refreshToken, u: H.localId })); await W.load(); return W; };
export const ende = () => { console.log(R.filter(x => x.startsWith('FAIL')).join('\n')); const f = R.filter(x => x.startsWith('FAIL')).length; console.log('TOTAL ' + R.length + ' FAIL ' + f); process.exit(f ? 1 : 0); };
