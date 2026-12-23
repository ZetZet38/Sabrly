// FENSTERROSE aus Sabrly: innen der Stern der fünf Gebete, außen die Habits, der Rahmen ist das Training der Woche. Maße wie rose() in der App
const KORALLE = "#FF9B85", LEISE = "#FFFFFF2E";
const roseKurz = a => ({ ph: a.p?.h ?? null, tr: Object.fromEntries(Object.keys(a.d).filter(d => a.d[d].tr).map(d => [d, a.d[d].tr[0] + a.d[d].tr[1]])), w: Object.fromEntries(Object.entries(a.w).map(([d, W]) => [d, Object.values(W.d).reduce((s, L) => s + L.length, 0)])) });
const RAD = Math.PI / 180, SX = 15 * Math.sin(36 * RAD), SY = 15 * Math.cos(36 * RAD) + 1.5, STERN = [[0, -2.6], [SX, -SY], [0, -30], [-SX, -SY]];
const blatt = n => { const a = Math.PI / n, W = r => r * Math.tan(a) - 1.5 / Math.cos(a); return [[0, -32.5], [W(39.5), -39.5], [W(53), -53], [0, -64], [-W(53), -53], [-W(39.5), -39.5]]; };
const rose = (R, d, { ink = INK, gold = GOLD, leer = LEISE, rahm = KORALLE, label } = {}) => {
  const E = R.T ? 71.5 : 65, f3 = v => Math.round((v + E) / (2 * E) * 1000) / 1000, drehen = (P, grad) => { const c = Math.cos(grad * RAD), s = Math.sin(grad * RAD); return [...P.map(([x, y], i) => [i ? "L" : "M", f3(x * c - y * s), f3(x * s + y * c)]), ["Z"]]; };
  const an = [], aus = [], ga = [], gu = [], N = R.H.length, m = N ? Math.max(1, Math.ceil(10 / N)) : 0, n = N * m, B = n ? blatt(n) : [];
  R.H.forEach((p, j) => { const k = p > 0 ? Math.max(1, Math.floor(p * m + 1e-9)) : 0; for (let q = 0; q < m; q++) (q < k && (m > 1 || p >= 1) ? an : aus).push(...drehen(B, (j * m + q) * 360 / n)); });
  if (R.P) for (let i = 0; i < 5; i++) (R.P.has(i) ? ga : gu).push(...drehen(STERN, i * 72));
  const bild = (L, fill) => { const T = []; for (let i = 0; i < L.length; i += 196) T.push(L.slice(i, i + 196)); return T.map(x => Path({ d: x, width: d, height: d, fill })); }, rahmen = [];
  if (R.T) { const [k, soll] = R.T, z = Math.max(1, soll), l = z > 1 ? 5 : 0, r = 68.5 / (2 * E), pkt = w => [0.5 + r * Math.cos(w * RAD), 0.5 + r * Math.sin(w * RAD)]; for (const on of [false, true]) { const p = []; for (let j = 0; j < z; j++) if (j < k === on) { const a = -90 + j * 360 / z + l / 2, b = -90 + (j + 1) * 360 / z - l / 2; p.push(["M", ...pkt(a)], ["A", 0.5, 0.5, r, a, b]); } if (p.length) rahmen.push(Path({ d: p, width: d, height: d, stroke: on ? rahm : leer, lineWidth: Math.max(2, d * 0.033) })); } }
  return ZStack({ width: d, height: d, label }, bild(aus, leer), bild(gu, leer), rahmen, bild(an, ink), bild(ga, gold));
};
// Was die Rose eines Tages zeigt. T nur für heute
const rosenTag = (ctx, D, woche) => {
  const a = ctx.state.a, d = D.d, H = a.h.filter(x => !x.w && gilt(x, d, D.wt)).map(x => Math.min(1, wert(ctx, x, d) / x.g)); let P = null, T = null;
  if (a.p && d >= a.p.s) { const r = a.v[d]?.[a.ph]; P = new Set(Array.isArray(r) ? r : []); for (let i = 0; i < 5; i++) { const o = ctx.state.o["p_" + d + "_" + i]; if (o) o.v ? P.add(i) : P.delete(i); } }
  if (woche) { const mo = D.n - D.wt; let k = 0; for (let i = 0; i < 7; i++) k += a.tr[isoOf(mo + i)] ?? 0; const soll = a.w[isoOf(mo)] ?? 0; if (soll || k) T = [k, soll || k]; }
  return { H, P, T, voll: (H.length > 0 || !!P) && H.every(p => p >= 1) && (!P || P.size === 5) };
};
