// SABRLY ESSEN: die Schale füllt sich mit dem Tag und sagt, wie viel Kalorien und Protein heute noch fehlen. Ab mittel dazu Kohlenhydrate und Fett.
// Quelle: dev/widgets/essen.js im Sabrly-Repo, gebaut mit dev/widgets/bauen.mjs. Alles kommt aus Sabrly, Sabrly schlägt keine Ziele vor.
/* TEIL verbindung */
/* TEIL grund */

const SAFRAN = { light: "#C04D08", dark: "#6E2A06" }, BRAUN = "#5A1E02", SCHALE = [["Protein", "#FFF3DC", 4], ["Kohlenhydrate", "#FFD566", 4], ["Fett", "#FF9A45", 9]];
// Aus dem Auszug bleibt nur, was dieses Widget braucht. aus: Ernährung ist in Sabrly abgeschaltet
const kurz = a => ({ aus: !a.e, e: a.e ?? null });
const zahl = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ".");
// Der Tag von heute. Nach Mitternacht ist noch nichts gegessen, bis Sabrly etwas anderes sagt. s = gegessen (null = unbekannt), z = Ziel (null = keins), m = Angaben fehlen
const heute = ctx => { const e = ctx.state.a.e, neu = e.d !== isoOf(wand(ctx.now, ctx.timeZone).n); return { z: e.z, s: neu ? [0, 0, 0, 0] : e.s, m: neu ? [0, 0, 0, 0] : e.m }; };
// Was über Kalorien und Protein zu sagen ist: Kopf, Zahl, Protein. Fehlen Angaben, steht „höchstens“ oder „mind.“ dabei. Über dem Ziel nur der Stand, ohne Wertung
const sagt = E => {
  const [s, p] = E.s, [z, zp] = E.z, r = z && s !== null ? Math.round(z - s) : null, rp = zp && p !== null ? Math.round(zp - p) : null, noch = r > 0;
  return { noch, kopf: noch ? (E.m[0] ? "Höchstens noch" : "Heute noch") : s === null ? "Kalorien unbekannt" : E.m[0] ? "Mindestens gegessen" : "Heute gegessen", k: s === null ? "?" : zahl(noch ? r : s), p: p === null ? "Protein unbekannt" : rp > 0 ? (noch ? "" : "noch ") + (E.m[1] ? "bis " : "") + zahl(rp) + " g Protein" : (E.m[1] ? "mind. " : "") + zahl(p) + " g Protein" + (noch ? " da" : "") };
};
// Höhe, bis zu der ein Anteil der Fläche die Schale füllt (sie ist unten schmaler), 0 = Rand, 1 = Boden
const tiefe = p => { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const x = (a + b) / 2; if (1 - 2 / Math.PI * (x * Math.sqrt(1 - x * x) + Math.asin(x)) > p) a = x; else b = x; } return a; };
// Die Schale aus Sabrly: Füllhöhe = Anteil am Kalorienziel, Schichten = Protein, Kohlenhydrate, Fett nach Kalorien. Über dem Ziel ein kleiner Berg
const schale = (E, w, label) => {
  const h = w * 0.5, R = 0.14, f3 = v => Math.round(v * 1000) / 1000, G = SCHALE.map(([, , k], i) => Math.max(0, E.s[i + 1] ?? 0) * k), sum = G.reduce((a, b) => a + b, 0), p = !(E.s[0] > 0) ? 0 : E.z[0] ? E.s[0] / E.z[0] : 0.62, voll = Math.min(1, p);
  // Halbe Ellipse von der Höhe y (0 Rand, 1 Boden) nach unten
  const koerper = y => { const B = 0.47, T = 1 - R - 0.07, x = B * Math.sqrt(Math.max(0, 1 - y * y)), n = 24, d = [["M", f3(0.5 - x), f3(R + T * y)]], a0 = Math.asin(y); for (let i = 1; i < n; i++) { const a = a0 + (Math.PI - 2 * a0) * i / n; d.push(["L", f3(0.5 - B * Math.cos(a)), f3(R + T * Math.sin(a))]); } d.push(["L", f3(0.5 + x), f3(R + T * y)], ["Z"]); return d; };
  let cum = 0; const Y = G.map((x, i) => { cum += sum ? x / sum : 1 / 3; return tiefe(voll * Math.min(1, cum)); }), teil = (d, fill) => Path({ d, width: w, height: h, fill });
  return ZStack({ width: w, height: h, label }, p > 1 ? teil([["M", 0.2, R], ["Q", 0.5, f3(R - Math.min(0.26, 0.1 + (p - 1) * 0.5)), 0.8, R], ["Z"]], SCHALE[2][1]) : null, teil(koerper(0), "#FFFFFF3D"), voll > 0 ? [2, 1, 0].map(i => teil(koerper(Y[i]), SCHALE[i][1])) : null,
    Path({ d: [["M", 0.02, R], ["L", 0.98, R], ["M", 0.38, 0.97], ["L", 0.62, 0.97]], width: w, height: h, stroke: INK, lineWidth: Math.max(2.5, w * 0.02), lineCap: "round" }));
};
const LEERE = { z: [null], s: [1, 1, 2, 0.6], m: [0, 0, 0, 0] };
const START = { name: "Sabrly Essen", satz: "Kalorien und Protein von heute", kurz: "Essen von heute", tief: BRAUN, grau: INK, punkt: "#5A1E0266", bild: (w, f) => (f === "medium" ? null : schale(LEERE, { small: 64, large: 140, extraLarge: 300 }[f] ?? 280)) };

widget = {
  layout: 2,
  initialState: LEER,
  leftOut: {},
  refreshMinutes: 30,
  async load(ctx) { await holen(ctx, kurz); },
  actions: { ...verbinden, async neu(ctx) { await widget.load(ctx); } },
  timeline: ctx => { const n = wand(ctx.now, ctx.timeZone).n; return ctx.state.a ? [1, 2].map(i => ({ at: zeitpunkt(n + i, 0, ctx.timeZone) + 1000, state: {} })) : []; },
  relevantNow(ctx) { const m = wand(ctx.now, ctx.timeZone).m; return ctx.state.st === "da" && !!ctx.state.a?.e && [420, 750, 1110].some(x => m >= x && m < x + 60); },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, root = { containerBackground: { linear: [SAFRAN, SAFRAN] }, tint: "#FFD566", color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL }, luft = Spacer({ minLength: 0 });
    if (ctx.state.st !== "da") return anfang(ctx, root, W, START);
    if (!ctx.state.a?.e) return VStack(root, luft, t(ctx.state.a ? "Ernährung ist aus" : "Noch keine Daten", 17, "semibold", { lineLimit: 2 }), g(ctx.state.a ? "In Sabrly einschalten" : "Öffne Sabrly einmal", 13), luft, leise("Aktualisieren", "neu"));
    const E = heute(ctx), T = sagt(E), bild = w => Button({ action: "neu", label: T.kopf + " " + T.k + " kcal, " + T.p + ". Aktualisieren" }, schale(E, w)), neu = rund("arrow-clockwise", "Aktualisieren", "neu", { color: INK, frameAlign: "topTrailing" });
    const gross = s => VStack({ align: "leading", spacing: 0 }, t(T.kopf, 15, "regular", { minScale: 0.75 }), HStack({ align: "baseline", spacing: 5 }, t(T.k, s, "bold", { minScale: 0.6, contentTransition: "numericText", accentable: true }), t("kcal", s > 40 ? 20 : 15, "semibold", { fixedSize: true })));
    if (f === "small") return VStack(root, gross(28), t(T.p, 15, "regular", { minScale: 0.7, padding: { top: 4 } }), luft, HStack({ maxWidth: "infinity" }, bild(92)));
    // Protein, Kohlenhydrate, Fett: Name, Stand, Balken in der Farbe ihrer Schicht
    const reihe = ([name, farbe], i, w, F) => { const s = E.s[i + 1], z = E.z[i + 1], stand = (s === null ? "?" : (E.m[i + 1] ? "≥ " : "") + zahl(s)) + (z ? " / " + zahl(z) : "") + " g"; return VStack({ spacing: 5, width: w, label: name + " " + stand }, HStack({ width: w, spacing: 4 }, t(name, F, "medium", LEFT), t(stand, F, "semibold", { monospacedDigit: true, fixedSize: true })), ZStack({ align: "leading", width: w, height: 8 }, Capsule({ fill: "#FFFFFF3D", width: w, height: 8 }), s > 0 ? Capsule({ fill: farbe, width: Math.max(8, w * (z ? Math.min(1, s / z) : 1)), height: 8 }) : null)); };
    const reihen = (w, gap, F = 15) => VStack({ spacing: gap, width: w }, SCHALE.map((x, i) => reihe(x, i, w, F)));
    if (f === "medium") { const l = 110, r = W - l - 18; return HStack({ ...root, align: "center", spacing: 18 }, VStack({ align: "leading", spacing: 0, width: l, maxHeight: "infinity" }, gross(28), luft, bild(l)), reihen(r, 16, 13)); }
    const kopf = ZStack({ align: "topTrailing", ...LEFT, frameAlign: "topTrailing" }, VStack({ align: "leading", spacing: 0, ...LEFT }, gross(48)), neu), stand = E.z[0] && E.s[0] !== null ? g((E.m[0] ? "mind. " : "") + zahl(E.s[0]) + " von " + zahl(E.z[0]) + " gegessen", 15, { color: INK }) : null;
    if (f === "extraWide") { const w = (W - 32) / 2; return HStack({ ...root, spacing: 32 }, VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, gross(48), luft, bild(w)), VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, HStack({ height: 32, ...LEFT }, stand, luft, neu), luft, reihen(w, 32), luft)); }
    if (f === "extraLarge") return VStack(root, kopf, luft, HStack({ maxWidth: "infinity" }, bild(W)), luft, stand, Spacer({ minLength: 12 }), reihen(W, 24));
    return VStack(root, kopf, luft, HStack({ maxWidth: "infinity" }, bild(190)), luft, stand, Spacer({ height: 8 }), reihen(W, 9));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const e = ctx.state.a?.e; if (!e) return Icon("bowl-food", { font: 28, label: "Sabrly Essen" }); const E = heute(ctx); return Gauge({ value: Math.min(E.s[0] ?? 0, E.z[0] || 1), max: E.z[0] || 1, valueLabel: sagt(E).k, label: "kcal", style: "circularCapacity" }); },
    rectangular: ctx => { const L = { font: 15, lineLimit: 1 }, V = (...x) => VStack({ align: "leading", spacing: 0, ...LEFT }, x); if (!ctx.state.a?.e) return V(Text("Sabrly Essen", { ...L, weight: "semibold" }), Text(ctx.state.a ? "Ernährung ist aus" : ctx.state.st === "da" ? "Öffne Sabrly einmal" : "Nicht verbunden", L)); const E = heute(ctx); return V(Text(sagt(E).kopf, { ...L, weight: "semibold", minScale: 0.7 }), Text(sagt(E).k + " kcal", L), Text(sagt(E).p, { ...L, minScale: 0.7 })); },
    inline: ctx => Text(ctx.state.a?.e ? (x => (x.noch ? "noch " : "") + x.k + " kcal")(sagt(heute(ctx))) : "Sabrly Essen"),
  },
};
