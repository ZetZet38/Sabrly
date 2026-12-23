// GEBETSTAG: Zeitfenster und Haken eines Tages, für alle Widgets gleich
const gebetKurz = a => {
  const p = a.p, tage = p ? Object.keys(p.z).sort().slice(0, 26) : [];
  return { p: p ? { b: p.b, s: p.s, l: p.l, z: Object.fromEntries(tage.map(d => [d, p.z[d]])) } : null, g: Object.fromEntries(tage.filter(d => a.d[d]).map(d => [d, { on: a.d[d].h?.[p.h] ?? [], pt: a.d[d].pt ?? {}, pm: a.d[d].pm ?? {} }])) };
};
// Ein Tag: Zeitfenster wie in Sabrly (Asr endet b Minuten vor Maghrib), Haken aus dem Auszug und aus dem Eingang. m = Minute seit Beginn dieses Tages
const tag = (ctx, n, m) => {
  const p = ctx.state.a?.p, d = isoOf(n), s = p?.z[d]; if (!s) return null;
  const u = k => +s.slice(k, k + 2) * 60 + +s.slice(k + 2, k + 4), z = { F: u(0), S: u(4), D: u(8), A: u(12), M: u(16), I: u(20), F2: 1440 + u(25) }, e = ctx.state.a.g[d] ?? {}, on = new Map((e.on ?? []).map(i => [i, e.pt?.[i] ?? null]));
  for (let i = 0; i < 5; i++) { const o = ctx.state.o["p_" + d + "_" + i]; if (o?.v && !on.has(i)) on.set(i, o.m); else if (o && !o.v && on.get(i) === o.m) on.delete(i); }
  const items = [[z.F, z.S], [z.D, z.A], [z.A, z.M - p.b], [z.M, z.I], [z.I, z.F2]].map(([a, b], i) => ({ i, n, name: p.l[i], s: a, e: b, m: on.get(i), mo: !!e.pm?.[i], st: on.has(i) ? "done" : d < p.s || m < a ? "wait" : m < b ? "now" : "miss" }));
  return { n, d, z, m, items, zahl: on.size };
};
// Der Tag, der gerade zählt: Bis Fajr gehört die Nacht zu Isha vom Vortag. held = was groß dasteht
const stand = ctx => {
  const w = wand(ctx.now, ctx.timeZone), h = tag(ctx, w.n, w.m); if (!h) return null;
  const T = (w.m < h.z.F && tag(ctx, w.n - 1, w.m + 1440)) || h, now = T.items.find(x => x.st === "now"), next = T.items.find(x => x.s > T.m), l = ctx.state.a.p.l;
  const held = now ? { i: now.i, name: now.name, at: now.e, jetzt: true } : next ? { i: next.i, name: next.name, at: next.s } : { i: -1, name: l[0], at: T.z.F2 };
  return { ...T, held: { ...held, ms: zeitpunkt(T.n, held.at, ctx.timeZone) }, now, offen: T.items.filter(x => x.st === "miss").at(-1), nacht: w.m < h.z.S || w.m >= h.z.M };
};
const rest = (s, font = 15) => HStack({ spacing: 4 }, g(s.held.jetzt ? "noch" : "in", font), Text({ date: s.held.ms, style: "timer" }, { font, weight: "semibold", color: GOLD, monospacedDigit: true, lineLimit: 1, fixedSize: true }));
