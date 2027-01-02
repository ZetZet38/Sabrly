// Ramadan und islamische Feiertage in der App gegen die amtlichen Listen von Diyanet (dev/kalender/diyanet.json, 2022 bis 2035)
import { readFileSync } from 'node:fs';
const W = new URL('../../../', import.meta.url), lies = p => readFileSync(new URL(p, W), 'utf8');
const s = lies('dev/src/js/kalender-daten.js'), A = JSON.parse(lies('dev/kalender/diyanet.json'));
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), wd = d => (new Date(d).getUTCDay() + 6) % 7, kNr = d => Math.round(Date.parse(d) / 864e5);
const { hidschra, islTage, HVON } = new Function('S', 'addDays', 'wd', 'kNr', s.slice(s.indexOf('const HVON='), s.indexOf('/* --- rechnen --- */')) + ';return { hidschra, islTage, HVON }')({ settings: {} }, addDays, wd, kNr);
let n = 0, f = 0; const ok = (t, c, i) => { n++; if (!c) { f++; console.log('FAIL', t, '::', JSON.stringify(i)); } };
const L = A.filter(a => a[0] >= HVON[1]), da = a => islTage(a[0]).map(x => x.n);
ok('genug Jahre', L.length > 290 && L.at(-1)[0] > '2035-12', [L.length, L.at(-1)]);
const tag = L.filter(([g, y, m, d]) => { const h = hidschra(g); return !(h && h.y === y && h.m === m && h.d === d); }); ok('jeder amtliche Tag hat dasselbe islamische Datum', !tag.length, tag);
const name = L.filter(a => a[4] && !da(a).includes(a[4])); ok('jeder amtliche Feiertag steht im Kalender', !name.length, name.map(a => [...a, da(a)]));
// und umgekehrt: nichts, was dort nicht steht (Ramadan zählt dort nur mit erstem und letztem Tag)
const S = new Set(L.map(a => a[0] + a[4])), zu = []; for (let d = HVON[1]; d <= '2035-12-31'; d = addDays(d, 1)) for (const x of islTage(d)) if (x.n !== 'Ramadan' && !S.has(d + x.n)) zu.push([d, x.n]); ok('nichts zu viel', !zu.length, zu);
console.log(`${n} Tests, ${f} Fehler`); process.exit(f ? 1 : 0);
