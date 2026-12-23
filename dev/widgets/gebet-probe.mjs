// Beispieltag für die Prüfung der verbundenen Ansichten (echte Zeiten von Berlin aus gebetszeiten/)
import fs from 'node:fs';
export function beispiel(zeit) {
  const Z = JSON.parse(fs.readFileSync(new URL('../../gebetszeiten/z/' + (process.env.PROBE_ORT || '10248') + '.json', import.meta.url))).days, D = 86400000, iso = i => new Date(zeit.getTime() + i * D).toISOString().slice(0, 10);
  const z = {}, g = {}, u = (s, k) => +s.slice(k, k + 2) * 60 + +s.slice(k + 2, k + 4);
  for (let i = -8; i < 17; i++) if (Z[iso(i)] && Z[iso(i + 1)]) z[iso(i)] = Z[iso(i)] + '|' + Z[iso(i + 1)].slice(0, 4);
  const plan = [[1, 1, 1, 1, 1], [0, 1, 1, 1, 1], [1, 1, 0, 1, 1], [1, 1, 1, 1, 1], [0, 1, 1, 1, 0], [1, 1, 1, 1, 1], [1, 1, 1, 0, 1], [1, 1, 1, 1, 1]], nach = [35, 24, 41, 12, 58];
  plan.forEach((P, k) => { const d = iso(-1 - k), on = [0, 1, 2, 3, 4].filter(i => P[i]), s = z[d]; if (s) g[d] = { on, pt: Object.fromEntries(on.map(i => [i, u(s, [0, 8, 12, 16, 20][i]) + (nach[i] * (k + 2)) % 71 + 3])), pm: k % 3 === 1 ? { 1: true } : {} }; });
  const h = zeit.getUTCHours() + 1; g[iso(0)] = { on: h > 7 ? [0] : [], pt: h > 7 ? { 0: u(z[iso(0)], 0) + 40 } : {}, pm: {} };
  return { st: 'da', code: '', note: '', a: { ds: 0, p: { b: 30, s: iso(-60), l: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'], z }, g, h: [{ i: 'wasser', g: 3, l: 0, d: null, s: iso(-60) }, { i: 'lesen', g: 1, l: 0, d: null, s: iso(-60) }, { i: 'dehnen', g: 1, l: 0, d: null, s: iso(-60) }], v: { [iso(0)]: { lesen: 1 } } }, o: {}, z: null };
}
