// SABRLY SCHICHT: klein zeigt nur, was gerade zählt (Gebet, Training oder was abends noch offen ist, je nach Schicht), ab mittel die Woche mit Früh, Spät, Nacht und Training.
// Quelle: dev/widgets/schicht.js im Sabrly-Repo, gebaut mit dev/widgets/bauen.mjs. Alles kommt aus Sabrly.
/* TEIL verbindung */
/* TEIL grund */
/* TEIL gebetstag */
/* TEIL habits */

const WT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], BLAU = { light: "#0D58B4", dark: "#0A3468" }, ROT = { light: "#BC2641", dark: "#6F1529" }, TINTE = { [TAG.light]: TIEF, [BLAU.light]: "#08305F", [ROT.light]: "#5E0F20" };
const SCHICHT = { F: { n: "Früh", c: "#FFD35C", y: 0 }, S: { n: "Spät", c: "#FF9F6B", y: 1 }, N: { n: "Nacht", c: "#B9C8FF", y: 2 } }, LEISE = "#FFFFFF2E";
// Aus dem Auszug bleibt nur, was dieses Widget braucht
const kurz = a => ({ ds: a.ds ?? 0, ...gebetKurz(a), ...habitsKurz(a, Object.keys(a.w).sort()[0] ?? ""), tr: Object.fromEntries(Object.keys(a.d).filter(d => a.d[d].tr).map(d => [d, a.d[d].tr])), w: a.w });
// Ein Tag im Plan: Schicht und Trainings, erledigt der Reihe nach je Art (Kraft, Lauf)
const plan = (ctx, n) => {
  const d = isoOf(n), i = (new Date(n * DAY).getUTCDay() + 6) % 7, W = ctx.state.a.w[isoOf(n - i)], z = [...(ctx.state.a.tr[d] ?? [0, 0])];
  return { n, d, i, s: SCHICHT[W?.s?.[i]] ?? null, L: (W?.d?.[i] ?? []).map(x => { const k = x.r ? 1 : 0, fertig = z[k] > 0; z[k]--; return { n: x.n, lauf: !!x.r, fertig }; }) };
};
const laufIcon = "person-simple-run", kraftIcon = "barbell";
// Wann Training passt, in Minuten ab Mitternacht: nach der Frühschicht, vor der Spätschicht, vor der Nachtschicht am Nachmittag. ab = wann der Abend beginnt
const ZEIT = { F: { von: 840, bis: 1200, ab: 1140, arbeit: [345, 840] }, S: { von: 510, bis: 780, ab: 1320, arbeit: [825, 1320] }, N: { von: 900, bis: 1200, ab: 1080, arbeit: [1305, 1440] }, 0: { von: 540, bis: 1200, ab: 1140, arbeit: [0, 0] } };
// Was gerade zählt, der Reihe nach: Gebet, das gerade begonnen hat oder bald endet · Training zu seiner Zeit · abends, was offen ist · sonst das laufende oder nächste Gebet
const jetztZaehlt = ctx => {
  const D = wandTag(ctx), m = wand(ctx.now, ctx.timeZone).m, P = plan(ctx, D.n), Z = ZEIT[Object.keys(SCHICHT).find(k => SCHICHT[k] === P.s) ?? 0], g = ctx.state.a.p && stand(ctx), L = dinge(ctx).filter(x => !x.fertig && x.art !== "gebet"), T = P.L.find(x => !x.fertig);
  const gebet = g && g.held.i >= 0 ? { art: "gebet", icon: "mosque", grund: g.night ? NACHT : TAG, kopf: g.held.jetzt ? "Jetzt" : "Danach", n: g.held.name, held: g.held, k: g.held.jetzt ? "p_" + g.d + "_" + g.held.i : null } : null, training = T ? { art: "training", icon: T.lauf ? laufIcon : kraftIcon, grund: ROT, kopf: "Training", n: T.n, x: P.s ? { Früh: "nach der Schicht", Spät: "vor der Schicht", Nacht: "vor der Schicht" }[P.s.n] : "heute frei" } : null;
  const s = g?.now, spaet = m >= Z.ab || m < D.m - m, offen = L.length ? { art: "offen", icon: "list-checks", grund: BLAU, kopf: L.length + " offen", n: L[0].n, e: L[0].e, x: L[0].x, k: L[0].k } : null;
  if (gebet?.k && s && (g.m - s.s < 45 || s.e - g.m <= 60)) return gebet;
  if (training && m >= Z.von && m < Z.bis) return training;
  if (offen && (spaet || m < (ctx.state.a.ds ?? 0) * 60)) return offen;
  return gebet ?? training ?? offen;
};
const zeigt = (ctx, D) => { const w = ctx.state.woche; return w && ctx.now - w < 30 * MIN ? 7 : 0; };
const START = { name: "Sabrly Schicht", satz: "Schichten und Training der Woche", kurz: "Was gerade zählt", tief: "#08305F", bild: (w, f) => HStack({ spacing: 6, align: "top" }, Object.values(SCHICHT).map(s => RoundedRectangle({ radius: 6, fill: s.c, width: Math.floor((w - 12) / 3), height: f === "small" ? 14 : f === "medium" ? 12 : f === "large" ? 26 : 60, margin: { top: s.y * (f === "small" ? 8 : f === "medium" ? 5 : f === "large" ? 22 : 60) } }))) };

widget = {
  layout: 2,
  initialState: LEER,
  leftOut: { small: ["neu", "woche"], medium: ["tick", "zurueck", "neu"], large: ["tick", "zurueck", "woche"], extraLarge: ["tick", "zurueck", "woche"] },
  refreshMinutes: 30,
  async load(ctx) { await holen(ctx, kurz); },
  actions: { ...verbinden, async neu(ctx) { await widget.load(ctx); }, async tick(ctx, args) { await abhaken(ctx, args.k); }, async zurueck(ctx) { await nimmZurueck(ctx); }, woche(ctx) { ctx.state.woche = zeigt(ctx) ? 0 : ctx.now; } },
  timeline: ctx => {
    const a = ctx.state.a, L = []; if (!a) return []; const w = ctx.state.woche; if (w) L.push(w + 30 * MIN + 1000);
    if (ctx.family === "small") for (let n = wandTag(ctx).n; n < wandTag(ctx).n + 2; n++) { const P = plan(ctx, n), Z = ZEIT[Object.keys(SCHICHT).find(k => SCHICHT[k] === P.s) ?? 0]; for (const m of [Z.ab, ...(P.L.length ? [Z.von, Z.bis] : [])]) L.push(zeitpunkt(n, m, ctx.timeZone) + 1000); const T = a.p && tag(ctx, n, 0); if (T) for (const x of T.items) L.push(zeitpunkt(n, x.s + 45, ctx.timeZone) + 1000, zeitpunkt(n, x.e - 60, ctx.timeZone) + 1000); }
    return wechsel(ctx, L, ctx.family === "small" ? 12 : 6);
  },
  relevantNow(ctx) { const a = ctx.state.a; if (ctx.state.st !== "da" || !a) return false; const x = jetztZaehlt(ctx); return !!x && (x.art === "training" || !!x.k); },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, wurzel = c => ({ containerBackground: { linear: [c, c] }, tint: "#FFD35C", color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL }), root = wurzel(BLAU), luft = Spacer({ minLength: 0 });
    if (ctx.state.st !== "da") return anfang(ctx, root, W, START);
    if (!ctx.state.a) return VStack(root, luft, t("Noch keine Daten", 17, "semibold"), g("Öffne Sabrly einmal", 13), luft, leise("Aktualisieren", "neu"));
    const D = wandTag(ctx);
    if (f === "small") {
      const x = jetztZaehlt(ctx), z = letzter(ctx), undo = z ? rund("arrow-u-up-left", "Rückgängig", "zurueck", KREIS) : null;
      if (!x) return VStack(wurzel(TAG), HStack({ height: 32, ...LEFT }, Icon("check-circle", { font: 28, style: "fill", color: GOLD }), luft, undo), luft, t("Alles geschafft", 20, "bold", { color: GOLD, lineLimit: 2 }));
      const tief = TINTE[x.grund.light] ?? TIEF, gold = x.art === "gebet" ? GOLD : x.art === "training" ? "#FFC2A6" : "#BFE0FF";
      const kopf = x.art === "gebet" && x.k ? Text({ date: x.held.ms, style: "timer" }, { font: 17, weight: "semibold", color: GOLD, monospacedDigit: true, lineLimit: 1, fixedSize: true }) : t(x.kopf, 13, "semibold", { color: gold }), gross = x.art === "gebet" || zeilen(x.n, 28, 122, 0.62) === 1, [gr, zz] = gross ? [28, 1] : [[17, 2], [15, 2]].find(([f, z]) => zeilen(x.n, f, 122, 0.6) <= z) ?? [13, 3];
      return VStack(wurzel(x.grund), HStack({ height: 32, spacing: 6, ...LEFT }, undo ? null : x.e ? t(x.e, 28, "regular", { fixedSize: true }) : Icon(x.icon, { font: 28, style: "fill", color: gold }), kopf, luft, undo), luft,
        t(x.n, gr, "bold", { lineLimit: zz, lineGap: 0, minScale: gross || zz === 3 ? 0.7 : 1, ...LEFT }), x.art === "gebet" && !x.k ? g("ab " + hm(x.held.at), 15) : x.x && x.art === "training" ? t(x.x, 15, "regular", { minScale: 0.8 }) : null, x.k ? [luft, knopf(x.art === "gebet" ? "Gebetet" : /\d\/\d/.test(x.x) ? "Noch eins, " + x.x : "Erledigt", "tick", { color: tief, height: 36 }, { k: x.k })] : null);
    }
    // Die Woche als Dienstplan: Früh oben, Spät in der Mitte, Nacht unten, darunter das Training
    const plus = zeigt(ctx), mo = D.n - D.wt, wahl = (n = plus) => rund(n ? "caret-left" : "caret-right", n ? "Diese Woche" : "Nächste Woche", "woche", KREIS), titel = n => (n ? "Nächste Woche" : "Diese Woche"), tage = n => WT.map((_, i) => plan(ctx, mo + n + i));
    const heutig = (() => { const P = plan(ctx, D.n); return "Heute " + (P.s ? P.s.n : "frei") + P.L.map(x => ", " + x.n).join(""); })();
    const zeichenT = (x, s) => Icon(x.fertig ? "check-circle" : x.lauf ? laufIcon : kraftIcon, { font: s, style: "fill", color: x.fertig ? "#FFD35C" : INK, label: x.n + (x.fertig ? ", erledigt" : "") });
    const brett = (n, w, H, h) => { const c = (w - 6 * 6) / 7; return HStack({ spacing: 6, align: "top" }, tage(n).map(P => { const jetzt = P.n === D.n, alt = P.n < D.n; return VStack({ spacing: 0, width: c }, t(WT[P.i], 15, jetzt ? "bold" : "regular", { color: jetzt ? "#FFD35C" : alt ? GRAY : INK }),
      ZStack({ align: "top", width: c, height: H, margin: { top: 6, bottom: 4 }, label: P.s ? P.s.n : "frei" }, RoundedRectangle({ radius: 8, fill: jetzt ? "#FFFFFF52" : LEISE, width: c, height: H }), P.s ? ZStack({ width: c, height: h, offset: { x: 0, y: P.s.y * (H - h) / 2 } }, RoundedRectangle({ radius: 8, fill: P.s.c, width: c, height: h }), t(P.s.n[0], 15, "bold", { color: "#0A2A55" })) : null), HStack({ spacing: 2, height: 20 }, P.L.slice(0, 2).map(x => zeichenT(x, 17)))); })); };
    if (f === "medium") return VStack(root, HStack({ height: 32, ...LEFT }, t(plus ? titel(7) : heutig, 17, "bold", { minScale: 0.7, ...LEFT }), wahl()), luft, brett(plus, W, 42, 22));
    // Größer: jeder Tag eine Zeile mit den ganzen Namen der Trainings
    const zeile = (P, h) => { const jetzt = P.n === D.n, alt = P.n < D.n, F = { color: jetzt ? "#FFD35C" : alt ? GRAY : INK, monospacedDigit: true }, fertig = P.L.length && P.L.every(x => x.fertig); return HStack({ spacing: 0, height: h, ...LEFT }, t(WT[P.i] + " " + +P.d.slice(8), 15, jetzt ? "bold" : "regular", { width: 54, frameAlign: "leading", ...F }),
      ZStack({ align: "leading", width: 144, height: 26 }, RoundedRectangle({ radius: 8, fill: jetzt ? "#FFFFFF52" : LEISE, width: 144, height: 26 }), P.s ? ZStack({ width: 68, height: 26, offset: { x: P.s.y * 38, y: 0 } }, RoundedRectangle({ radius: 8, fill: P.s.c, width: 68, height: 26 }), t(P.s.n, 15, "semibold", { color: "#0A2A55" })) : null),
      !P.L.length ? Spacer({ minLength: 0 }) : t(P.L.map(x => x.n).join(", "), 15, "medium", { lineLimit: 2, lineGap: 0, padding: { leading: 12 }, ...LEFT, ...F }), fertig ? Icon("check-circle", { font: 17, style: "fill", color: "#FFD35C", label: "erledigt" }) : null); };
    const woche = (n, h, breit) => List({ id: "woche" + n, spacing: 0 }, Header({ height: 32, padding: { trailing: breit } }, t(titel(n), 20, "bold", LEFT)), tage(n).map(P => zeile(P, h))), neu = rund("arrow-clockwise", "Aktualisieren", "neu"), naechste = h => VStack({ align: "leading", spacing: 0 }, HStack({ height: 32, ...LEFT }, t(titel(7), 20, "bold")), Spacer({ height: 8 }), brett(7, f === "extraWide" ? (W - 32) / 2 : W, h, f === "extraWide" ? 100 : 52));
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 }, VStack({ spacing: 0, width: (W - 32) / 2, maxHeight: "infinity" }, woche(0, 40, 0)), ZStack({ align: "topTrailing", width: (W - 32) / 2 }, naechste(226), neu));
    if (f === "extraLarge") return VStack(root, ZStack({ align: "topTrailing", height: 306 }, woche(0, 39, 40), neu), luft, naechste(112));
    return ZStack({ ...root, align: "topTrailing", frameAlign: "topTrailing" }, woche(plus, 40, 80), HStack({ spacing: 8 }, neu, wahl()));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const P = ctx.state.a && plan(ctx, wandTag(ctx).n); return P?.s ? VStack({ spacing: 0 }, Icon(P.s.y === 2 ? "moon" : P.s.y ? "sun-horizon" : "sun", { font: 20, style: "fill" }), Text(P.s.n, { font: 13, weight: "semibold" })) : Icon("calendar-blank", { font: 28, label: "Sabrly Schicht" }); },
    rectangular: ctx => { const L = { font: 15, lineLimit: 1 }, V = (...x) => VStack({ align: "leading", spacing: 0, ...LEFT }, x); if (!ctx.state.a) return V(Text("Sabrly Schicht", { ...L, weight: "semibold" }), Text(ctx.state.st === "da" ? "Öffne Sabrly einmal" : "Nicht verbunden", L)); const D = wandTag(ctx), P = plan(ctx, D.n), M = plan(ctx, D.n + 1), T = P.L.map(x => x.n).join(", "); return V(Text("Heute " + (P.s?.n ?? "frei"), { ...L, weight: "semibold" }), T ? Text(T, { ...L, minScale: 0.7 }) : null, Text("Morgen " + (M.s?.n ?? "frei"), L)); },
    inline: ctx => { const P = ctx.state.a && plan(ctx, wandTag(ctx).n); return Text(P ? (P.s?.n ?? "Frei") + (P.L[0] ? ", " + P.L[0].n : "") : "Sabrly Schicht"); },
  },
};
