// SABRLY HEUTE: die Fensterrose von heute, was noch offen ist (jede Zeile abhakbar) und der Monat aus Rosen.
// Quelle: dev/widgets/heute.js im Sabrly-Repo, gebaut mit dev/widgets/bauen.mjs. Alles kommt aus Sabrly.
/* TEIL verbindung */
/* TEIL grund */
/* TEIL gebetstag */
/* TEIL habits */
/* TEIL rose */

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], WT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
// Aus dem Auszug bleibt nur, was dieses Widget braucht
const kurz = a => ({ ds: a.ds ?? 0, ...gebetKurz(a), ...habitsKurz(a, ""), ...roseKurz(a) }), noetig = ["pht", 31];

const EINFARBIG = { ink: INK, gold: INK, rahm: INK, leer: { color: INK, opacity: 0.25 } };   // Sperrbildschirm
const FORM = { H: [1, 1, 1, 1, 1], P: new Set([0, 1, 2, 3, 4]), T: null };
const START = { name: "Sabrly Heute", satz: "Offenes sehen und hier abhaken", kurz: "Hier abhaken", bild: (w, f) => (f === "medium" ? null : rose(FORM, { small: 34, large: 70, extraLarge: 250 }[f] ?? 150)) };
// „noch 3 offen“, sonst das nächste Gebet, und wenn auch das getan ist: „Alles geschafft“. Fehlen die Gebetszeiten für heute, weiß das nur Sabrly
const lage = (ctx, n) => { if (n) return "noch " + n + " offen"; const p = ctx.state.a.p, s = p && stand(ctx), T = s?.items.some(x => x.st !== "done"); return p && !s ? ALT : T && !s.held.jetzt ? s.held.name + " ab " + hm(s.held.at) : "Alles geschafft"; };

widget = {
  layout: 2,
  initialState: LEER,
  leftOut: { small: ["neu", "tick", "zurueck"], large: ["tick", "zurueck"] },
  refreshMinutes: 30,
  async load(ctx) { await holen(ctx, kurz); },
  actions: { ...verbinden, async neu(ctx) { await widget.load(ctx); }, async tick(ctx, args) { await abhaken(ctx, args.k); }, async zurueck(ctx) { await nimmZurueck(ctx); } },
  timeline: ctx => wechsel(ctx, [], ctx.family === "small" || ctx.family === "medium" ? 12 : 4),   // Der Rosenmonat ist ein großes Bild: wenige Einträge
  relevantNow(ctx) { return ctx.state.st === "da" && !!ctx.state.a && wandTag(ctx).m >= 1140 && offen(ctx) > 0; },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, root = { containerBackground: { linear: [TAG, TAG] }, tint: GOLD, color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL }, luft = Spacer({ minLength: 0 });
    if (ctx.state.st !== "da") return anfang(ctx, root, W, START);
    if (!ctx.state.a) return VStack(root, luft, t("Noch keine Daten", 17, "semibold"), g("Öffne Sabrly einmal", 13), luft, leise("Aktualisieren", "neu"));
    const D = wandTag(ctx), R = rosenTag(ctx, D, true), L = dinge(ctx), n = L.filter(x => !x.fertig).length, z = letzter(ctx), satz = lage(ctx, n), frei = satz === "Alles geschafft", alt = satz === ALT, sagt = "Dein Tag, " + satz;
    if (f === "small") return VStack({ ...root, align: "center" }, rose(R, 98, { label: sagt }), luft, t(alt ? "Öffne Sabrly" : satz, 15, "semibold", { color: frei ? GOLD : INK, minScale: 0.8 }));
    const eck = z ? rund("arrow-u-up-left", "Rückgängig", "zurueck", { color: INK, frameAlign: "center", clip: "circle", border: { color: "#FFFFFF66", width: 1 } }) : rund("arrow-clockwise", "Aktualisieren", "neu");
    // Nichts mehr zu tun: sagen, was als Nächstes kommt
    const ruhe = big => { const s = ctx.state.a.p && stand(ctx); return VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "leading" }, t(frei || alt ? satz : "Gerade nichts offen", big ? 20 : 17, "bold", { minScale: 0.8 }), s ? g(s.held.name + (s.held.jetzt ? " bis " : " ab ") + hm(s.held.at)) : null); };
    const liste = h => (L.length ? List({ id: "offen", spacing: 0 }, L.map(x => dingZeile(x, h))) : ruhe(h > 36));
    if (f === "medium") return HStack({ ...root, align: "center", spacing: 16 }, VStack({ spacing: 0, width: 84, maxHeight: "infinity" }, Button({ action: "neu", label: sagt + ". Aktualisieren" }, rose(R, 84)), luft, HStack({ height: 34, spacing: 4, align: z ? "center" : "baseline" }, z ? eck : n ? [t(n, 28, "bold", { contentTransition: "numericText" }), g("offen", 15)] : alt ? null : t(frei ? "fertig" : "0 offen", 17, "bold", { color: frei ? GOLD : INK }))), VStack({ align: "leading", spacing: 0, ...FULL }, liste(L.length > 3 ? 32 : 40)));
    // Rosenmonat: jeder vergangene Tag eine Rose, was noch kommt eine Zahl
    const erster = D.n - +D.d.slice(8) + 1, monat = new Date(erster * DAY), tage = new Date(Date.UTC(monat.getUTCFullYear(), monat.getUTCMonth() + 1, 0)).getUTCDate(), vor = (monat.getUTCDay() + 6) % 7, reihen = Math.ceil((vor + tage) / 7);
    const gitter = (w, h) => { const c = w / 7, rh = Math.min(48, Math.floor(h / reihen)), d = Math.min(c, rh) - 5; return VStack({ spacing: 0, align: "leading" }, HStack({ spacing: 0, height: 20 }, WT.map((x, i) => g(x, 13, { width: c, textAlign: "center", weight: i === D.wt ? "semibold" : "regular", color: i === D.wt ? INK : GRAY }))),
      Array.from({ length: reihen }, (_, r) => HStack({ spacing: 0, height: rh }, Array.from({ length: 7 }, (_, i) => { const k = r * 7 + i - vor, m = erster + k, X = { n: m, d: isoOf(m), wt: i }; if (k < 0 || k >= tage) return Spacer({ width: c }); if (m > D.n) return g(k + 1, 13, { width: c, textAlign: "center", monospacedDigit: true });
        const T = rosenTag(ctx, X), eins = T.H.length || T.P; return ZStack({ width: c, height: rh, label: k + 1 + ". " + MONATE[monat.getUTCMonth()] + (T.voll ? ", alles geschafft" : "") }, m === D.n ? Circle({ stroke: INK, lineWidth: 2, width: d + 6, height: d + 6 }) : null, eins ? rose(T, m === D.n ? d - 2 : d, T.voll ? { ink: GOLD } : {}) : g(k + 1, 13)); })))); };
    const kopf = VStack({ align: "leading", spacing: 0, ...LEFT }, HStack({ height: 34, ...LEFT }, t(MONATE[monat.getUTCMonth()], 28, "bold", { minScale: 0.7 }), luft, f === "extraWide" ? null : f === "large" ? rund("arrow-clockwise", "Aktualisieren", "neu") : eck), f === "large" ? g(alt ? satz : "Heute " + satz.replace("Alles", "alles"), 15) : null);
    if (f === "extraWide") { const w = (W - 32) / 2; return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, kopf, luft, gitter(w, 258)), VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, HStack({ height: 34, ...LEFT }, t("Heute", 20, "bold"), g(satz, 15, { margin: { leading: 8 } }), luft, eck), VStack({ align: "leading", spacing: 0, padding: { top: 8 }, ...FULL }, liste(L.length > 6 ? 42 : 44)))); }
    if (f === "extraLarge") return VStack(root, kopf, luft, gitter(W, 252), luft, HStack({ height: 36, ...LEFT }, t("Heute", 20, "bold"), luft, g(satz, 15)), VStack({ align: "leading", spacing: 0, height: 160, padding: { top: 8 }, ...LEFT }, liste(L.length > 4 ? 32 : 36)));
    return VStack(root, kopf, luft, gitter(W, 246));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    // Die Fensterrose wie im kleinen Widget, nur ohne Farbe: gefüllt ist geschafft
    circular: ctx => { const a = ctx.state.a; if (!a) return Icon("flower-lotus", { font: 28, label: "Sabrly Heute" }); return rose(rosenTag(ctx, wandTag(ctx), true), 56, { ...EINFARBIG, label: "Dein Tag, " + lage(ctx, offen(ctx)) }); },
    rectangular: ctx => { const L = { font: 15, lineLimit: 1 }, V = (...x) => VStack({ align: "leading", spacing: 0, ...LEFT }, x); if (!ctx.state.a) return V(Text("Sabrly Heute", { ...L, weight: "semibold" }), Text(ctx.state.st === "da" ? "Öffne Sabrly einmal" : "Nicht verbunden", L)); const O = dinge(ctx).filter(x => !x.fertig), satz = lage(ctx, 0);
      return HStack({ spacing: 8, ...LEFT }, rose(rosenTag(ctx, wandTag(ctx), true), 56, EINFARBIG), V(Text(O.length ? "Noch " + O.length + " offen" : satz === ALT ? "Sabrly Heute" : "Geschafft", { ...L, weight: "semibold", minScale: 0.8 }), Text(O.length ? O[0].n : satz.replace("Alles geschafft", "Alles erledigt"), { ...L, font: 13, lineLimit: 2, minScale: 0.75, privacy: true }))); },
    inline: ctx => { const n = ctx.state.a && offen(ctx); return Text(!ctx.state.a || lage(ctx, n) === ALT ? "Sabrly Heute" : "Sabrly: " + (n ? "noch " + n + " offen" : "geschafft")); },
  },
};
