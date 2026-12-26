// SABRLY SPRUCH: der Spruch des Tages aus Sabrly, groß auf grünem Verlauf. In groß dazu die Fensterrose von heute.
// Quelle: dev/widgets/spruch.js im Sabrly-Repo, gebaut mit dev/widgets/bauen.mjs. Alles kommt aus Sabrly.
/* TEIL verbindung */
/* TEIL grund */
/* TEIL gebetstag */
/* TEIL habits */
/* TEIL rose */

const VERLAUF = { linear: [{ light: "#0A4A2B", dark: "#062C1A" }, { light: "#12703F", dark: "#0B4427" }, { light: "#1A7D44", dark: "#125932" }], from: "top", to: "bottom" };
// Aus dem Auszug bleibt nur, was dieses Widget braucht: die Sprüche und die letzten Tage für die Rose
const kurz = a => ({ ds: a.ds ?? 0, ...gebetKurz(a), ...habitsKurz(a, Object.keys(a.d).sort().slice(-8)[0] ?? ""), ...roseKurz(a), t: [], q: a.q, qa: a.qa }), noetig = ["ph", 1];
// Der Spruch von heute. Reichen die vorgemerkten 14 Tage nicht, beginnen sie von vorn
const spruch = (ctx, n) => { const q = ctx.state.a.q, L = Object.keys(q).sort(), s = q[isoOf(n)] ?? q[L[((n % L.length) + L.length) % L.length]]; return s ?? null; };
// Größte Schrift, mit der der Spruch in w × h Punkte passt. Serifen sind schmal: etwa 0,47 der Schriftgröße je Zeichen
const passt = (s, w, h, G) => { for (const f of G) { const z = zeilen(s, f, w, 0.49); if (z * f * 1.2 <= h) return [f, z]; } const f = G[G.length - 1]; return [f, Math.max(1, Math.floor(h / (f * 1.2)))]; };
const satzbild = (s, w, h, G) => { const [f, z] = passt(s, w, h, G); return t(s, f, "regular", { design: "serif", lineLimit: z, lineGap: 0, minScale: 0.6, width: w, frameAlign: "leading", textAlign: "leading", accentable: true }); };
const START = { name: "Sabrly Spruch", satz: "Dein Spruch des Tages", kurz: "Spruch des Tages", grau: INK, punkt: "#062C1A80", bild: (w, f) => (f === "medium" ? null : rose({ H: [1, 1, 1, 1, 1], P: new Set([0, 1, 2, 3, 4]), T: null }, { small: 34, large: 70, extraLarge: 250 }[f] ?? 150)) };

widget = {
  layout: 2,
  initialState: LEER,
  leftOut: { small: ["neu"], medium: ["neu"] },
  refreshMinutes: 60,
  async load(ctx) { await holen(ctx, kurz); },
  actions: { ...verbinden, async neu(ctx) { await widget.load(ctx); } },
  timeline: ctx => { if (!ctx.state.a) return []; const n = wandTag(ctx).n; return [1, 2, 3].map(i => ({ at: zeitpunkt(n + i, ctx.state.a.ds * 60, ctx.timeZone) + 1000, state: {} })); },
  relevantNow(ctx) { const m = wand(ctx.now, ctx.timeZone).m; return ctx.state.st === "da" && !!ctx.state.a && m >= 330 && m < 480; },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, H = ctx.height - 40, root = { containerBackground: VERLAUF, tint: GOLD, color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL }, luft = Spacer({ minLength: 0 });
    if (ctx.state.st !== "da") return anfang(ctx, root, W, START);
    const D = ctx.state.a && wandTag(ctx), q = ctx.state.a && spruch(ctx, D.n); if (!q) return VStack(root, luft, t(!ctx.state.a ? "Noch keine Daten" : ctx.state.a.qa ? "Ausgeblendet" : "Noch kein Spruch", 17, "semibold"), g(!ctx.state.a ? "Öffne Sabrly einmal" : ctx.state.a.qa ? "In Sabrly unter „Sätze und Verse“ wieder einschalten" : "In Sabrly unter „Sätze und Verse“ eintragen", 13, { color: INK, lineLimit: 3 }), luft, leise("Aktualisieren", "neu"));
    const quelle = o => (q.s ? g(q.s, f === "small" ? 13 : 15, { minScale: 0.7, color: "#FFFFFFE6", ...o }) : null), qh = q.s ? 20 : 0;
    if (f === "small") return VStack(root, luft, satzbild(q.t, W, H - qh, [28, 20, 17, 15, 13]), luft, q.s ? quelle() : null);
    if (f === "medium") return VStack(root, luft, satzbild(q.t, W, H - qh, [34, 28, 20, 17, 15, 13]), luft, quelle());
    const R = rosenTag(ctx, D, true), tagn = new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", weekday: "long" }).format(D.n * DAY), datum = new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", day: "numeric", month: "long" }).format(D.n * DAY), neu = rund("arrow-clockwise", "Aktualisieren", "neu", { color: INK, frameAlign: "topTrailing" });
    const kopf = d => HStack({ spacing: 14, align: "center", ...LEFT }, rose(R, d, { label: "Deine Fensterrose von heute" }), VStack({ align: "leading", spacing: 0, ...LEFT }, t(tagn, 20, "bold"), Spacer({ height: 6 }), g(datum, 15)));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ align: "leading", spacing: 12, width: 210 }, rose(R, 210, { label: "Deine Fensterrose von heute" }), t(tagn + ", " + datum, 17, "semibold", { minScale: 0.7 })), VStack({ align: "leading", spacing: 0, ...FULL }, HStack({ height: 32, ...LEFT }, luft, neu), luft, satzbild(q.t, W - 242, H - 80 - qh, [48, 34, 28, 20, 17]), Spacer({ height: 12 }), quelle(), luft));
    if (f === "extraLarge") return VStack(root, ZStack({ align: "topTrailing", ...LEFT, frameAlign: "topTrailing" }, HStack(LEFT, rose(R, 220, { label: "Deine Fensterrose von heute" })), neu), Spacer({ height: 14 }), t(tagn + ", " + datum, 17, "semibold", { minScale: 0.7 }), luft, satzbild(q.t, W, H - 290 - qh, [48, 34, 28, 20, 17, 15]), luft, quelle());
    const d = 72; return VStack(root, ZStack({ align: "topTrailing", ...LEFT, frameAlign: "topTrailing" }, kopf(d), neu), luft, satzbild(q.t, W, H - d - 24 - qh, [48, 34, 28, 20, 17, 15]), luft, quelle());
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    rectangular: ctx => { const q = ctx.state.a && spruch(ctx, wandTag(ctx).n); return Text(q ? q.t : "Sabrly Spruch", { font: q && q.t.length > 44 ? 13 : 15, design: "serif", lineLimit: 3, minScale: 0.7, ...LEFT }); },
  },
};
