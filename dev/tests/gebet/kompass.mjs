// Kaaba-Kompass, Rechnen (dev/src/js/kompass-daten.js): Richtung, Entfernung, Sonne, Missweisung, Umrisse. Feste Werte aus unabhängigen Quellen, ohne Bildschirm und Netz.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../src/js/kompass-daten.js', import.meta.url), 'utf8');
const { KAABA, gUm, gAb, km, kaabaVon, sonneBei, sonneWende, RAND, missweisung, landBild } = new Function(src + ';return {KAABA,gUm,gAb,km,kaabaVon,sonneBei,sonneWende,RAND,missweisung,landBild}')();
let f = 0, n = 0; const ok = (t, c, i = '') => { n++; console.log((c ? 'PASS ' : 'FAIL ') + t + (c ? '' : ' :: ' + i)); if (!c) f++; }, nah = (t, a, b, d) => ok(t, Math.abs(gAb(a, b)) <= d, `${a} statt ${b}`);

ok('Winkel', gUm(-10) === 350 && gUm(725) === 5 && gAb(10, 350) === 20 && gAb(350, 10) === -20 && gAb(180, 180) === 0);
// Richtung zur Kaaba: [Breite, Länge, Richtung, km]
for (const [o, la, lo, q, e] of [['Berlin', 52.52, 13.405, 136.7, 4120], ['Köln', 50.94, 6.96, 126.8, 4342], ['Istanbul', 41.01, 28.95, 151.6, 2405], ['London', 51.507, -0.128, 119, 4793], ['New York', 40.713, -74.006, 58.5, 10306], ['Tokio', 35.69, 139.69, 293, 9484], ['Kapstadt', -33.92, 18.42, 23.4, 6535], ['Jakarta', -6.2, 106.82, 295.1, 7920]]) {
  nah('Richtung ' + o, kaabaVon(la, lo), q, .15); ok('Entfernung ' + o, Math.abs(km(la, lo, ...KAABA) - e) < 25, km(la, lo, ...KAABA)); }
// Zweimal im Jahr steht die Sonne senkrecht über der Kaaba: Dann zeigt sie überall, wo Tag ist, genau dorthin. Prüft Sonne und Richtung gegeneinander
for (const t of ['2026-05-28T09:18Z', '2026-07-16T09:27Z', '2027-05-28T09:18Z', '2027-07-16T09:27Z']) { const ms = Date.parse(t); ok('Sonne über der Kaaba ' + t, sonneBei(ms, ...KAABA).h > 89.6, sonneBei(ms, ...KAABA).h);
  for (const [o, la, lo] of [['Berlin', 52.52, 13.405], ['Lissabon', 38.72, -9.14], ['Delhi', 28.61, 77.21], ['Nairobi', -1.29, 36.82]]) nah(`… von ${o} aus dieselbe Richtung`, sonneBei(ms, la, lo).az, kaabaVon(la, lo), .7); }
// Sonnenstand: mittags im Süden, Auf- und Untergang nach den amtlichen Zeiten (Minuten in UTC)
{ const m = t => { const d = new Date(t); return d.getUTCHours() * 60 + d.getUTCMinutes() }, W = (t, la, lo) => m(sonneWende(Date.parse(t), la, lo)), q = (t, a, b) => ok(t, Math.abs(a - b) <= 2, a + ' statt ' + b);
  q('Berlin 21.6. Aufgang 4:43', W('2026-06-21T00:00Z', 52.52, 13.405), 2 * 60 + 43); q('Berlin 21.6. Untergang 21:33', W('2026-06-21T12:00Z', 52.52, 13.405), 19 * 60 + 33);
  q('Berlin 21.12. Aufgang 8:15', W('2026-12-21T00:00Z', 52.52, 13.405), 7 * 60 + 15); q('Berlin 21.12. Untergang 15:54', W('2026-12-21T12:00Z', 52.52, 13.405), 14 * 60 + 54);
  nah('mittags im Süden', sonneBei(Date.parse('2026-03-20T11:14Z'), 52.52, 13.405).az, 180, 1); ok('Höhe mittags 21.6.', Math.abs(sonneBei(Date.parse('2026-06-21T11:08Z'), 52.52, 13.405).h - 60.9) < .1);
  ok('Mitternachtssonne: kein Untergang', sonneWende(Date.parse('2026-06-21T12:00Z'), 69.65, 18.96) === 0); ok('nachts unter dem Rand', sonneBei(Date.parse('2026-12-21T23:00Z'), 52.52, 13.405).h < RAND); }
// Missweisung: Prüfwerte des World Magnetic Model 2025 (NOAA/BGS, Höhe 0 km, 2025,0 und 2027,5)
for (const [t, la, lo, d] of [['2025-01-01T00:00Z', 80, 0, 1.28], ['2025-01-01T00:00Z', 0, 120, -.16], ['2025-01-01T00:00Z', -80, 240, 68.78], ['2027-07-02T15:00Z', 80, 0, 2.59], ['2027-07-02T15:00Z', 0, 120, -.24], ['2027-07-02T15:00Z', -80, 240, 68.49]]) nah(`Missweisung ${la}/${lo} ${t.slice(0, 4)}`, missweisung(la, lo, Date.parse(t)), d, .011);
{ const d = missweisung(52.52, 13.405, Date.parse('2027-01-01T00:00Z')); ok('Missweisung Berlin um 5°', d > 4.8 && d < 5.7, d); }
// das Feldmodell gilt bis Ende 2029: rechtzeitig erinnern
ok('Feldmodell noch gültig (sonst dev/kompass/daten.cjs)', Date.now() < Date.UTC(2029, 9, 1));
// Umrisse: überall ein Bild, nichts Kaputtes, die Stadt in der Mitte an Land
for (const [o, la, lo] of [['Berlin', 52.52, 13.405], ['Tokio', 35.69, 139.69], ['New York', 40.7, -74], ['Auckland', -36.85, 174.76]]) { const s = landBild(la, lo); ok('Umrisse ' + o, /^M[\d.\- MLZ]+Z$/.test(s) && s.length > 1500, s.slice(0, 80)); }
console.log(`${n} Tests, ${f} Fehler`); process.exit(f ? 1 : 0);
