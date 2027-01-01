// Ortsliste gegen die Gebetszeiten: Aus Mittag und Tageslänge folgt die Lage jeder deutschen Stadt. Passt die Lage in orte.json nicht dazu, zeigt der Kompass (und „Standort verwenden“) falsch.
import fs from 'node:fs';
import { gesucht } from '../../../scripts/gebetszeiten.mjs';
const R = new URL('../../../gebetszeiten/', import.meta.url), O = JSON.parse(fs.readFileSync(new URL('orte.json', R))), D = Math.PI / 180;
let f = 0, n = 0; const ok = (t, c, i = '') => { n++; console.log((c ? 'PASS ' : 'FAIL ') + t + (c ? '' : ' :: ' + i)); if (!c) f++; };
// Bei diesen Orten stimmt die Lage auf der Karte, nur die Zeiten der Quelle gelten für einen Ort weiter weg
const GROB = new Set([10136, 10979, 11113, 16762, 10353, 17929]);
const berlin = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Berlin', hour: 'numeric', hourCycle: 'h23' }), off = {}, sonne = {};
const tag = d => { const t = Date.parse(d + 'T12:00Z'), k = t / 864e5 + 2440587.5 - 2451545, L = (280.46 + .9856474 * k) % 360, g = (357.528 + .9856003 * k) * D, l = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D, e = 23.439 * D;
  off[d] = (+berlin.format(t) - 12) * 60; sonne[d] = [Math.asin(Math.sin(e) * Math.sin(l)), 4 * ((L - Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / D + 540) % 360 - 180)] };
const min = (s, i) => +s.slice(i * 4, i * 4 + 2) * 60 + +s.slice(i * 4 + 2, i * 4 + 4), med = a => a.sort((p, q) => p - q)[a.length >> 1];
const alle = O.countries.flatMap(c => c.states.flatMap(s => s.cities.map(x => ({ land: c.id, id: x[0], n: x[1], la: x[2], lo: x[3] })))), ohne = alle.filter(x => !(Number.isFinite(x.la) && Number.isFinite(x.lo)));
ok('jeder Ort hat eine Lage', !ohne.length, ohne.map(x => x.n).join());
ok('keine Kennung doppelt', new Set(alle.map(x => x.id)).size === alle.length);
const L = alle.filter(x => x.land === 13 && x.la != null).map(x => { const T = JSON.parse(fs.readFileSync(new URL(`z/${x.id}.json`, R))).days, b = []; let lon = 0, k = 0;
  for (const d in T) { if (!d.startsWith('2026-')) continue; if (!sonne[d]) tag(d); const [de, eq] = sonne[d], a = min(T[d], 1), u = min(T[d], 4); lon += (720 - ((a + u) / 2 - off[d]) - eq) / 4; k++; b.push([de, u - a]) } return { ...x, lonE: lon / k, b } });
const lang = (la, de) => 8 / D * Math.acos(Math.max(-1, Math.min(1, (Math.sin(-.833 * D) - Math.sin(la * D) * Math.sin(de)) / (Math.cos(la * D) * Math.cos(de))))); // Tageslänge in Minuten
// Die Quelle rundet und schlägt etwas auf: an allen Orten zusammen eichen
const auf = med(L.map(x => med(x.b.filter(b => Math.abs(b[0]) < .05).map(([de, t]) => t - lang(x.la, de)))));
for (const x of L) { let a = 45, b = 57; for (let i = 0; i < 22; i++) { const c = (a + b) / 2; x.b.reduce((s, [de, t]) => s + (Math.abs(de) > .2 ? (lang(c, de) + auf - t) * Math.sign(de) : 0), 0) > 0 ? b = c : a = c } x.laE = (a + b) / 2 }
const dl = med(L.map(x => x.lonE - x.lo)), db = med(L.map(x => x.laE - x.la)), weit = L.map(x => ({ ...x, w: Math.hypot((x.laE - db - x.la) * 111, (x.lonE - dl - x.lo) * 111 * Math.cos(x.la * D)) }));
ok('Eichung trifft', med(weit.map(x => x.w)) < 2, med(weit.map(x => x.w)));
const falsch = weit.filter(x => x.w > 20 && !GROB.has(x.id)); ok(`Lage passt zu den Gebetszeiten (${L.length} Orte)`, L.length > 1200 && !falsch.length, falsch.map(x => `${x.n} ${x.id}: ${Math.round(x.w)} km`).join(', '));
ok('Städte im Ausland: auch türkisch geschrieben', gesucht(['ISTANBUL', 'ANKARA', 'IZMIR'], 'İSTANBUL') === 'ISTANBUL' && gesucht(['ISTANBUL', 'ANKARA', 'IZMIR'], 'İZMİR') === 'IZMIR' && !gesucht(['ISTANBUL'], 'İZNİK'));
console.log(`${n} Tests, ${f} Fehler`); process.exit(f ? 1 : 0);
