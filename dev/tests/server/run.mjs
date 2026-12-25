// Tests für server/mitteilungen.js
import crypto from 'node:crypto'; import { dienst, geraet, token, auf, zu, warte, bis, KONF } from './umgebung.mjs';
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('PASS ' + n); } else { bad++; console.log('FAIL ' + n + (x !== undefined ? ' – ' + JSON.stringify(x) : '')); } };
const [S, S2] = await Promise.all([dienst(), dienst()]), A = token('konto-a'), B = token('konto-b'), now = () => Date.now(), sek = 'geheimes-kennwort-a1', h = () => 'h' + crypto.randomBytes(9).toString('base64url');
const E = (g, t, txt, x = {}) => ({ h: h(), i: x.i || h(), t, l: 900, c: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, zu(v, txt)])), ...x });
const adr = g => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.e]));
// läuft nebenher in einem eigenen Dienst, weil der zweite Versuch erst nach 10 Sekunden kommt
const nochmal = (async () => {
  let n = 0; S2.status = () => (n++ ? 201 : 503); const g = { iphone: geraet() }; await S2.ruf('/plan', { g: adr(g), s: sek, p: [E(g, now() + 200, 'nochmal')] }, { tok: A }); await bis(() => S2.post.length);
  T('Fehler bei Apple: ein zweiter Versuch folgt', !!(await bis(() => S2.post.length > 1, 14000)) && auf(g.iphone, S2.post[1].body) === 'nochmal'); await warte(300); T('und nur einer', S2.post.length === 2); await S2.ende(); })();
// Neuer Plan, während ein Fehler noch auf seine Wiederholung wartet: Sie kommt trotzdem. Was inzwischen abgehakt ist, nicht.
const wieder = (async () => {
  const S3 = await dienst(), C = token('konto-w'), g = { iphone: geraet() }, n = {}, kurz = ({ c, ...e }) => e, lies = () => S3.post.map(x => auf(g.iphone, x.body)).sort().join(); S3.status = x => { const t = auf(g.iphone, x.body); n[t] = (n[t] || 0) + 1; return n[t] > 1 ? 201 : 503; };
  const a = E(g, now() + 300, 'offen'), b = E(g, now() + 300, 'abgehakt'), c = E(g, now() + 36e5, 'später'); await S3.ruf('/plan', { g: adr(g), s: sek, p: [a, b, c] }, { tok: C }); await bis(() => S3.post.length > 1); await warte(400);
  await S3.ruf('/plan', { g: adr(g), s: sek, p: [kurz(a), kurz(c)] }, { tok: C }); await bis(() => S3.post.length > 2, 13000); await warte(500); T('neuer Plan nach einem Fehler: der zweite Versuch kommt, Abgehaktes nicht', lies() === 'abgehakt,offen,offen', lies()); await S3.ende(); })();
try {
  // Schlüssel und Zugang
  let r = await S.ruf('/'); const K = r.j && r.j.k; T('öffentlicher Schlüssel, 65 Byte', r.st === 200 && Buffer.from(K || '', 'base64url').length === 65);
  T('Schlüssel bleibt gleich', (await S.ruf('/')).j.k === K); T('nur für Sabrly freigegeben', r.h.get('access-control-allow-origin') === KONF.vars.HERKUNFT);
  r = await S.ruf('/', undefined, { her: 'https://fremd.example' }); T('fremde Seite abgelehnt', r.st === 403 && !r.h.get('access-control-allow-origin'));
  r = await S.ruf('/plan', undefined, { m: 'OPTIONS' }); T('Voranfrage des Browsers', r.st === 204 && /Authorization/.test(r.h.get('access-control-allow-headers')));
  const g1 = { iphone: geraet() }, P0 = { g: adr(g1), s: sek, p: [] };
  T('ohne Anmeldung nichts', (await S.ruf('/plan', P0)).st === 401);
  T('abgelaufene Anmeldung', (await S.ruf('/plan', P0, { tok: token('konto-a', { exp: Math.floor(now() / 1000) - 600 }) })).st === 401);
  T('Anmeldung eines anderen Projekts', (await S.ruf('/plan', P0, { tok: token('konto-a', { aud: 'anderes' }) })).st === 401);
  T('Anmeldung ohne Unterschrift', (await S.ruf('/plan', P0, { tok: token('konto-a', {}, { alg: 'none' }) })).st === 401);
  T('verfälschte Anmeldung', (await S.ruf('/plan', P0, { tok: A.replace(/\.[^.]+\./, '.' + Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(A.split('.')[1], 'base64url')), sub: 'konto-b' })).toString('base64url') + '.') })).st === 401);
  { const R = []; for (const kid of ['toString', 'constructor', '__proto__', 'unbekannt']) R.push((await S.ruf('/plan', P0, { tok: token('konto-a', {}, { kid }) })).st); R.push((await S.ruf('/plan', P0, { tok: Buffer.from('null').toString('base64url') + A.slice(A.indexOf('.')) })).st); T('unbekannte Schlüsselnummer wird abgelehnt', R.every(x => x === 401), R); }
  T('gibt es nicht', (await S.ruf('/x', {}, { tok: A })).st === 404);

  // Eingaben
  for (const [n, u] of [['fremder Server', 'https://example.com/x'], ['kein https', 'http://web.push.apple.com/x'], ['anderer Port', 'https://web.push.apple.com:8443/x'], ['angehängte Domain', 'https://web.push.apple.com.example.com/x'], ['Zugang in der Adresse', 'https://web.push.apple.com@example.com/x']]) T('Adresse abgelehnt: ' + n, (await S.ruf('/plan', { ...P0, g: { a: u } }, { tok: A })).st === 400);
  T('kaputter Inhalt', (await S.ruf('/plan', '{', { tok: A, roh: 1 })).st === 400); T('ohne Geräte', (await S.ruf('/plan', { ...P0, g: {} }, { tok: A })).st === 400);
  T('zu viele Einträge', (await S.ruf('/plan', { ...P0, p: Array.from({ length: 501 }, () => ({ h: h(), i: h(), t: 1, l: 60 })) }, { tok: A })).st === 400);
  T('zu groß', (await S.ruf('/plan', 'x'.repeat(1.6e6), { tok: A, roh: 1 })).st === 413);

  // Pünktlich senden
  const t0 = now(), a = E(g1, t0 + 700, 'Asr · 14:12', { o: 'gruppe1' }), b = E(g1, t0 + 1500, 'Asr · noch 2 h', { i: 'stumm-1' }), c = E(g1, t0 + 60000, 'später');
  r = await S.ruf('/plan', { g: adr(g1), s: sek, p: [c, a, b] }, { tok: A }); T('Plan angenommen', r.st === 200 && r.j.n === 3 && !r.j.tot.length && /^[0-9a-f]{64}\./.test(r.j.k), r); const zugang = r.j.k;
  await bis(() => S.post.length); const x = S.post[0]; T('pünktlich', x && x.am - a.t >= -500 && x.am - a.t < 1200, x && x.am - a.t); T('richtiges Gerät', x.url === g1.iphone.e);
  T('Text nur auf dem Gerät lesbar', auf(g1.iphone, x.body) === 'Asr · 14:12' && !x.body.toString('latin1').includes('Asr'));
  T('Kopfzeilen', x.h['content-encoding'] === 'aes128gcm' && x.h.ttl === '900' && x.h.urgency === 'high' && x.h.topic === 'gruppe1', x.h);
  const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(x.h.authorization), cl = JSON.parse(Buffer.from(m[2], 'base64url')), raw = Buffer.from(m[4], 'base64url');
  const pk = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') }, format: 'jwk' });
  T('Ausweis stimmt', m[4] === K && crypto.verify('SHA256', Buffer.from(m[1] + '.' + m[2]), { key: pk, dsaEncoding: 'ieee-p1363' }, Buffer.from(m[3], 'base64url')) && cl.aud === 'https://web.push.apple.com' && /^https:/.test(cl.sub) && cl.exp - now() / 1000 < 86400 && cl.exp > now() / 1000, cl);

  // Stummschalten (Claude-Widget)
  T('Stummschalten mit falschem Kennwort', (await S.ruf('/still', { k: zugang.slice(0, -2) + 'zz', i: ['stumm-1'] }, { her: null })).st === 403);
  T('Stummschalten ohne Anmeldung', (await S.ruf('/still', { k: zugang, i: ['stumm-1', 'gibt-es-nicht'] }, { her: null })).st === 200);
  await warte(Math.max(0, b.t - now()) + 500); T('stummgeschaltet: kommt nicht', S.post.length === 1);

  // Neuer Plan: Bekanntes ohne Text, Gestrichenes kommt nicht, Vergangenes nie doppelt
  const t1 = now(), d = E(g1, t1 + 900, 'neu'), ohne = ({ c, ...e }) => e, weg = E(g1, t1 + 700, 'gestrichen');
  T('mit zusätzlichem Eintrag', (await S.ruf('/plan', { g: adr(g1), s: sek, p: [c, weg] }, { tok: A })).j.n === 2);
  r = await S.ruf('/plan', { g: adr(g1), s: sek, p: [a, ohne(c), ohne(d)] }, { tok: A }); T('fehlender Text wird gemeldet', r.st === 409 && r.j.fehlt.length === 1 && r.j.fehlt[0] === d.h, r.j);
  r = await S.ruf('/plan', { g: adr(g1), s: sek, p: [a, ohne(c), d] }, { tok: A }); T('Bekanntes ohne Text, Gesendetes fällt weg', r.st === 200 && r.j.n === 2, r.j);
  await bis(() => S.post.length > 1); await warte(400); T('Gestrichenes kommt nicht, nichts doppelt', S.post.length === 2 && auf(g1.iphone, S.post[1].body) === 'neu', S.post.length);
  // Während der Plan unterwegs war, wurde etwas fällig: kommt sofort, einmal
  const e = E(g1, now() - 800, 'gerade eben'); await S.ruf('/plan', { g: adr(g1), s: sek, p: [ohne(c), { ...e, t: now() - 50 }] }, { tok: A }); await bis(() => S.post.length > 2); T('gerade eben fällig: kommt sofort', S.post.length === 3 && auf(g1.iphone, S.post[2].body) === 'gerade eben');
  const f = E(g1, now() - 200000, 'alt'); r = await S.ruf('/plan', { g: adr(g1), s: sek, p: [f] }, { tok: A }); T('längst vorbei: kommt nicht', r.j.n === 0);

  // Zwei Geräte, eins gibt es nicht mehr
  const g2 = { iphone: geraet(), ipad: geraet() }; S.post.length = 0; S.status = p => p.url === g2.ipad.e ? 410 : 201;
  await S.ruf('/plan', { g: adr(g2), s: sek, p: [E(g2, now() + 300, 'eins'), E(g2, now() + 1100, 'zwei')] }, { tok: A }); await bis(() => S.post.length >= 3); await warte(300);
  T('an beide Geräte, danach nur noch ans vorhandene', S.post.length === 3 && S.post.filter(p => p.url === g2.ipad.e).length === 1, S.post.length);
  r = await S.ruf('/plan', { g: adr(g2), s: sek, p: [] }, { tok: A }); T('App erfährt vom toten Gerät', r.j.tot.join() === 'ipad', r.j); r = await S.ruf('/plan', { g: adr({ iphone: g2.iphone }), s: sek, p: [] }, { tok: A }); T('danach vergessen', !r.j.tot.length);
  r = await S.ruf('/plan', { g: adr(g2), s: sek, p: [ohne(E(g2, now() + 9e5, 'x'))] }, { tok: A }); T('neues Gerät: Text wird nachgefordert', r.st === 409);

  // Probe, getrennte Konten, Löschen
  const g3 = { iphone: geraet() }; S.status = () => 201; S.post.length = 0; const g4 = { handy: geraet('fcm.googleapis.com') }; r = await S.ruf('/jetzt', { g: adr(g4), p: [E(g4, 0, 'Probe')] }, { tok: B }); T('Probe kommt sofort an', r.j.r.handy === 201 && auf(g4.handy, S.post[0].body) === 'Probe' && JSON.parse(Buffer.from(S.post[0].h.authorization.split('.')[1], 'base64url')).aud === 'https://fcm.googleapis.com');
  S.post.length = 0; await S.ruf('/plan', { g: adr(g3), s: sek, p: [E(g3, now() + 900, 'A')] }, { tok: A }); await S.ruf('/plan', { g: adr(g4), s: 'geheimes-kennwort-b1', p: [E(g4, now() + 900, 'B')] }, { tok: B });
  T('löschen', (await S.ruf('/aus', {}, { tok: B })).st === 200); await bis(() => S.post.length); await warte(700); T('Konten sind getrennt, Gelöschtes kommt nicht', S.post.length === 1 && auf(g3.iphone, S.post[0].body) === 'A');
  // Pausenende: liegt neben dem Plan, nur eine, an ein Gerät
  S.post.length = 0; const g6 = { iphone: geraet() }, P6 = token('konto-p'), pz = (p, tok = P6) => S.ruf('/pause', { g: adr(g6), p }, { tok }); T('Pause: ohne Anmeldung nicht', (await S.ruf('/pause', { g: adr(g6), p: [] })).st === 401);
  let q0 = E(g6, now() + 700, 'Pause 1', { l: 180, o: 'gr' }); r = await pz([q0]); T('Pause: auch ohne Plan', r.st === 200 && r.j.n === 1, r); await bis(() => S.post.length); T('Pause: pünktlich', S.post.length === 1 && auf(g6.iphone, S.post[0].body) === 'Pause 1' && Math.abs(S.post[0].am - q0.t) < 700 && S.post[0].h.ttl === '180' && S.post[0].h.topic === 'gr', S.post[0] && S.post[0].am - q0.t);
  await S.ruf('/plan', { g: adr(g6), s: sek, p: [E(g6, now() + 1300, 'Plan')] }, { tok: P6 }); await pz([E(g6, now() + 500, 'ersetzt')]); await pz([E(g6, now() + 800, 'Pause 2')]); await bis(() => S.post.length > 2); T('Pause: die neue ersetzt die alte, der Plan läuft weiter', S.post.slice(1).map(x => auf(g6.iphone, x.body)).join() === 'Pause 2,Plan', S.post.length);
  await pz([E(g6, now() + 600, 'weg')]); r = await pz([]); await S.ruf('/plan', { g: adr(g6), s: sek, p: [] }, { tok: P6 }); await warte(1000); T('Pause: „Weiter“ löscht sie', r.st === 200 && S.post.length === 3, S.post.length); await pz([E(g6, now() - 60000, 'vorbei')]); await pz([E(g6, now() + 5 * 36e5, 'zu weit')]); T('Pause: höchstens eine je Aufruf', (await pz([E(g6, now(), 'a'), E(g6, now(), 'b')])).st === 400);
  await pz([E(g6, now() + 500, 'gelöscht')]); await S.ruf('/aus', {}, { tok: P6 }); await warte(900); T('Pause: Vorbei zählt nicht, Löschen nimmt sie mit', S.post.length === 3, S.post.length);
  // Claude-Widgets: Konnte Sabrly den Eingang nicht lesen (w), bleibt dort Abgehaktes stumm. Was Sabrly selbst stummschaltet (a), gilt nur bis zum nächsten Plan.
  { S.post.length = 0; const g = { iphone: geraet() }, tok = token('konto-still'), L = ['Widget', 'Sabrly', 'offen'].map(t => E(g, now() + 1500, t, { o: 'gruppe-' + t })), plan = (p, x) => S.ruf('/plan', { g: adr(g), s: sek, p, ...x }, { tok }), k = (await plan(L)).j.k;
    await S.ruf('/still', { k, i: ['gruppe-Widget'] }, { her: null }); await S.ruf('/still', { k, i: ['gruppe-Sabrly'], a: 1 }, { her: null }); await plan(L.map(ohne), { w: 1 }); await warte(Math.max(0, L[0].t - now()) + 700);
    const da = S.post.map(x => auf(g.iphone, x.body)).sort().join(); T('Eingang nicht gelesen: im Widget Abgehaktes bleibt stumm', da === 'Sabrly,offen', da); }
  // Zwei Geräte: Eins hakt ab, das andere wacht nur auf (neu: 0) und kennt den letzten Plan nicht
  { S.post.length = 0; const g = { iphone: geraet() }, tok = token('konto-zwei'), a = E(g, now() + 1500, 'abgehakt'), b = E(g, now() + 1500, 'offen'), plan = async (p, x) => (await S.ruf('/plan', { g: adr(g), s: sek, p, ...x }, { tok })).j;
    const alt = await plan([a, b], { neu: 1 }); await plan([ohne(b)], { v: alt.am, neu: 1 }); const r2 = await plan([a, ohne(b)], { v: alt.am || 1, neu: 0 }); await warte(Math.max(0, b.t - now()) + 700);
    const da = S.post.map(x => auf(g.iphone, x.body)).join(); T('nur aufgewacht: überschreibt den neueren Plan nicht', da === 'offen' && r2.alt === 1, [da, r2]);
    T('mit einer Änderung oder aus einer alten App: gilt', (await plan([], { v: 1, neu: 1 })).n === 0 && (await plan([])).n === 0); }
  // Eine Adresse, die der Dienst nicht kennt, hält die anderen Geräte nicht auf
  { S.post.length = 0; const g = { iphone: geraet(), pc: geraet('push.unbekannt.example') }; r = await S.ruf('/plan', { g: adr(g), s: sek, p: [E(g, now() + 300, 'eins')] }, { tok: token('konto-fremd') }); await bis(() => S.post.length, 2500); await warte(200);
    T('unbekannte Adresse: die anderen Geräte bekommen ihren Plan', r.st === 200 && (r.j.fremd || []).join() === 'pc' && S.post.length === 1 && S.post[0].url === g.iphone.e, r); }
  // Spätes „gibt es nicht mehr“ für die alte Adresse sperrt die neue nicht
  { S.post.length = 0; const x = { iphone: geraet() }, y = { iphone: geraet() }, tok = token('konto-neu'); S.status = async p => { if (p.url !== x.iphone.e) return 201; await warte(700); return 410; }; await S.ruf('/plan', { g: adr(x), s: sek, p: [E(x, now() + 200, 'alt')] }, { tok }); await bis(() => S.post.length);
    await S.ruf('/plan', { g: adr(y), s: sek, p: [E(y, now() + 1500, 'neu')] }, { tok }); await bis(() => S.post.length > 1, 3000); S.status = () => 201; T('spätes 410 für die alte Adresse sperrt die neue nicht', S.post.length === 2 && S.post[1].url === y.iphone.e, S.post.length); }
  // Großer Plan: drei Geräte, 200 Einträge
  const g5 = { a: geraet(), b: geraet(), c: geraet() }, viel = Array.from({ length: 200 }, (_, i) => E(g5, now() + 36e5 + i * 9e5, 'x'.repeat(260))), t5 = now(); r = await S.ruf('/plan', { g: adr(g5), s: sek, p: viel }, { tok: token('konto-c') }); T('großer Plan passt', r.st === 200 && r.j.n === 200, [r, JSON.stringify(viel).length]);
  { const g = { a: geraet() }, tok = token('konto-z'), P = { g: adr(g), s: sek, p: [] }, k = (await S.ruf('/plan', P, { tok })).j.k; const L = await Promise.all(Array.from({ length: 70 }, () => S.ruf('/still', { k, i: ['x'] }, { her: null }))); T('viele Haken bremsen das Planen nicht', L.some(q => q.st !== 200) && (await S.ruf('/plan', P, { tok })).st === 200); }
  { const g = { a: geraet() }, tok = token('konto-w'), e = [E(g, now() + 6e4, 'Wechsel')], P = s => ({ g: adr(g), s, p: e }), k = (await S.ruf('/plan', P(sek), { tok })).j.k, k2 = (await S.ruf('/plan', { ...P('w' + sek.slice(1)), p: e.map(({ c, ...x }) => x) }, { tok })).j.k, still = k => S.ruf('/still', { k, i: ['x'] }, { her: null }); T('neuer Zugang: der alte schaltet nichts mehr stumm, Texte bleiben', !!k2 && k2 !== k && (await still(k)).st === 403 && (await still(k2)).st === 200, [k, k2]); }
  { const g = { a: geraet() }, tok = token('konto-n'), e = [E(g, now() + 6e4, 'Reihe')], P = async (n, x) => (await S.ruf('/plan', { g: adr(g), s: 'n' + n + sek.slice(2), p: e, ...x }, { tok })).j.k, still = async k => (await S.ruf('/still', { k, i: ['x'] }, { her: null })).st; const k1 = await P(1), k2 = await P(2, { sn: 2e12 }), k3 = await P(1), k4 = await P(3, { sn: 1e12 });
    T('neuer Zugang bleibt, wenn danach ein Gerät ohne ihn plant', (await still(k1)) === 403 && (await still(k2)) === 200 && k3 === k2 && k4 === k2, [k1, k2, k3, k4]); const k5 = await P(4, { sn: 2e12 + 1 }), k6 = await P(5, { sn: 'x' }); T('der nächste Wechsel gilt wieder', (await still(k2)) === 403 && (await still(k5)) === 200 && k6 === k5); }
  T('Bremse', (await Promise.all(Array.from({ length: 70 }, () => S.ruf('/plan', { g: adr(g5), s: sek, p: [] }, { tok: token('konto-d') })))).some(q => q.st === 429));
  T('Google nur selten gefragt', S.google <= 2, S.google); T('keine fremden Aufrufe', !S.fremd.length, S.fremd);
} catch (e) { T('ohne Absturz', false, String(e && e.stack) + (e && e.cause ? " Ursache: " + e.cause.stack : "")); }
await Promise.all([nochmal, wieder]); await S.ende(); console.log(`ALL ${ok + bad} PASS ${ok} FAIL ${bad}`); process.exit(bad ? 1 : 0);
