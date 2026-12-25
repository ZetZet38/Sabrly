// SABRLY SCHICHT: klein zeigt die Schicht, die läuft oder als nächste kommt, und die Tage danach, ab mittel die ganze Woche mit Terminen und Training.
// Quelle: dev/widgets/schicht.js im Sabrly-Repo, gebaut mit dev/widgets/bauen.mjs. Alles kommt aus dem Kalender in Sabrly.
/* TEIL verbindung */
/* TEIL grund */
/* TEIL gebetstag */
/* TEIL habits */

const WT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], LANG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"], MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const PETROL = { light: "#07747C", dark: "#05474E" }, TINTE = "#04343A", LEISE = "#FFFFFF2E", HELL = "#FFD35C";
// Farben und Höhen wie im Kalender der App: Früh oben, Spät in der Mitte, Nacht unten, rund um die Uhr über alles
const TON = { y: "#FFD35C", o: "#FFB07C", r: "#FF9A9F", b: "#8FC6FF", n: "#C3CDFF", t: "#83E5D9", g: "#9DE6B4", p: "#D5C6FF" }, OHNE = { F: { n: "Früh", k: "F", c: "y", y: 0 }, S: { n: "Spät", k: "S", c: "r", y: 1 }, N: { n: "Nacht", k: "N", c: "b", y: 2 } };
// Aus dem Auszug bleibt nur, was dieses Widget braucht
const kurz = a => ({ ds: a.ds ?? 0, tr: Object.fromEntries(Object.keys(a.d).filter(d => a.d[d].tr).map(d => [d, a.d[d].tr])), w: a.w, k: a.k ?? null }), noetig = ["", 0];
const min = h => (h ? +h.slice(0, 2) * 60 + +h.slice(3) : null);
const artVon = x => { if (!x) return null; const v = min(x.v), b = min(x.b), l = v === null || b === null ? 0 : b > v ? b - v : b - v + 1440; return { ...x, v, b: b === null ? null : v + l, y: x.y ?? (l >= 1200 ? 3 : v === null || (v >= 240 && v < 660) ? 0 : v >= 660 && v < 1080 ? 1 : 2) }; };
// Ein Tag: s = Schicht, u = Urlaub oder Krank, da = der Plan kennt den Tag (sonst gilt die Schicht aus der Trainingswoche, wenn dort eine steht; „~“ = Sabrly kennt ihn auch nicht), L = Trainings (erledigt der Reihe nach je Art), E = Termine
const plan = (ctx, n) => {
  const a = ctx.state.a, d = isoOf(n), i = (new Date(n * DAY).getUTCDay() + 6) % 7, W = a.w?.[isoOf(n - i)], z = [...(a.tr?.[d] ?? [0, 0])], k = a.k?.d?.[d], x = k === "~" ? undefined : k, q = x === undefined ? OHNE[W?.s?.[i]] ?? null : null, alt = !a.k && W?.s && Object.keys(W.s).length > 0;
  return { n, d, i, u: { "-u": "Urlaub", "-k": "Krank" }[x] ?? "", s: x !== undefined ? artVon(a.k.a[x]) : q, da: x !== undefined || !!q || alt, E: a.k?.e?.[d] ?? [], L: (W?.d?.[i] ?? []).map(q => { const k = q.r ? 1 : 0, fertig = z[k] > 0; z[k]--; return { n: q.n, lauf: !!q.r, fertig }; }) };
};
const heute = ctx => wand(ctx.now, ctx.timeZone);
const hatPlan = ctx => { const n = heute(ctx).n; for (let i = -1; i < 14; i++) if (plan(ctx, n + i).s) return true; return false; };
// Der letzte Tag, den der Auszug kennt, ist vorbei: Sabrly war lange nicht offen
const zuEnde = ctx => { const a = ctx.state.a, W = Object.values(a.w ?? {}).some(x => Object.keys(x.s ?? {}).length) ? Object.keys(a.w) : [], L = [...Object.keys(a.k?.d ?? {}), ...W.map(w => isoOf(Date.parse(w) / DAY + 6))].sort(); return L.length > 0 && L.at(-1) < isoOf(heute(ctx).n); };
// Welcher Tag groß dasteht: die Schicht, die gerade läuft (auch die Nacht von gestern), sonst heute, nach Feierabend morgen
const dran = ctx => {
  const h = heute(ctx), M = (n, m) => zeitpunkt(n, m, ctx.timeZone);
  for (const n of [h.n - 1, h.n]) { const P = plan(ctx, n), m = h.m + (h.n - n) * 1440; if (!P.s || P.s.b == null) continue; if (m >= P.s.v && m < P.s.b) return { P, jetzt: true, ms: M(n, P.s.b) }; if (n === h.n && m >= P.s.b && plan(ctx, n + 1).da) return { P: plan(ctx, n + 1), morgen: true }; }
  return { P: plan(ctx, h.n) };
};
// Bis wann frei oder Urlaub ist: „bis Freitag“, „bis 6. Januar“, bei einem Tag die nächste Schicht
const bisWann = (ctx, P) => {
  let n = P.n + 1, X = plan(ctx, n); if (!P.da) return X.s ? "dann " + X.s.n : zuEnde(ctx) ? ALT : ""; while (n < P.n + 40 && X.da && !X.s && X.u === P.u) X = plan(ctx, ++n); if (!X.da) return "";
  const l = n - 1, D = new Date(l * DAY); return l === P.n ? (X.s ? "dann " + X.s.n : "heute") : l - heute(ctx).n < 7 ? "bis " + LANG[(D.getUTCDay() + 6) % 7] : "bis " + D.getUTCDate() + ". " + MON[D.getUTCMonth()];
};
const name = P => P.u || P.s?.n || (P.da ? "Frei" : "Kein Plan"), klein = P => (P.u || P.s ? name(P) : P.da ? "frei" : "kein Plan"), zeiten = s => (s.v == null ? "" : hm(s.v) + (s.b == null ? "" : " bis " + hm(s.b)));
// Tage nebeneinander: gleiche Schichten hängen zusammen, frei ist ein Punkt. c = Breite eines Tages, h = Höhe eines Bands, st = Stufe. schrift: "k" = Kürzel an jedem Tag, "tag" = Wochentag, an dem das Band beginnt
const baender = (T, c, h, st, schrift) => {
  const R = [], H = h + 2 * st; T.forEach((P, i) => { const z = R.at(-1), k = P.u || P.s?.n; if (!k) return; if (z && z.k === k && z.i + z.l === i) z.l++; else R.push({ k, i, l: 1, P }); });
  return ZStack({ align: "topLeading", frameAlign: "topLeading", width: c * T.length, height: H, label: T.map(P => WT[P.i] + " " + name(P)).join(", ") }, T.map((P, i) => (P.u || P.s ? null : Circle({ fill: P.da ? "#FFFFFF8C" : LEISE, width: 4, height: 4, offset: { x: i * c + c / 2 - 2, y: H / 2 - 2 } }))),
    R.map(z => RoundedRectangle({ radius: Math.min(8, h / 2), fill: z.P.u ? "#FFFFFF47" : TON[z.P.s.c] ?? TON.t, width: z.l * c - 3, height: !z.P.u && z.P.s.y === 3 ? H : h, offset: { x: z.i * c + 1.5, y: z.P.u ? st : z.P.s.y === 3 ? 0 : z.P.s.y * st } })),
    schrift === "tag" ? R.map(z => t(WT[z.P.i], 13, "semibold", { color: z.P.u ? INK : TINTE, width: c - 3, height: h, offset: { x: z.i * c + (z.l > 1 ? 3 : 1.5), y: z.P.u || z.P.s.y === 3 ? st : z.P.s.y * st } })) : null,
    schrift === "k" ? T.map((P, i) => (P.u || P.s ? t(P.u ? P.u[0] : P.s.k, 15, "bold", { color: P.u ? INK : TINTE, width: c, height: h, textAlign: "center", offset: { x: i * c, y: P.u ? st : P.s.y === 3 ? st : P.s.y * st } }) : null)) : null);
};
const zeigt = ctx => { const w = ctx.state.woche; return w && ctx.now - w < 30 * MIN ? 7 : 0; };
const BEISPIEL = ["F", "F", "S", "S", "N", "N", ""].map((k, i) => ({ i, da: true, u: "", s: OHNE[k] ?? null }));
const START = { name: "Sabrly Schicht", satz: "Dein Schichtplan auf einen Blick", kurz: "Dein Schichtplan", tief: TINTE, punkt: "#00000033", bild: (w, f) => baender(BEISPIEL, w / 7, ...({ small: [12, 9], medium: [10, 6], large: [26, 20] }[f] ?? [50, 40])) };

widget = {
  layout: 2,
  initialState: LEER,
  leftOut: { small: ["neu", "woche"], medium: ["neu"], large: ["woche"], extraLarge: ["woche"] },
  refreshMinutes: 30,
  async load(ctx) { await holen(ctx, kurz); },
  actions: { ...verbinden, async neu(ctx) { await widget.load(ctx); }, woche(ctx) { ctx.state.woche = zeigt(ctx) ? 0 : ctx.now; } },
  // Ein Bild je Wechsel: Mitternacht, Beginn und Ende der Schichten
  timeline: ctx => {
    const a = ctx.state.a, h = heute(ctx).n, w = ctx.state.woche, L = w ? [w + 30 * MIN + 1000] : []; if (!a) return [];
    for (let n = h - 1; n < h + 4; n++) { const s = plan(ctx, n).s; L.push(zeitpunkt(n, 0, ctx.timeZone) + 1000); if (s?.b != null) L.push(zeitpunkt(n, s.v, ctx.timeZone) + 1000, zeitpunkt(n, s.b, ctx.timeZone) + 1000); }
    return [...new Set(L)].filter(at => at > ctx.now + 1000).sort((x, y) => x - y).slice(0, 8).map(at => ({ at, state: {} }));
  },
  relevantNow(ctx) { if (ctx.state.st !== "da" || !ctx.state.a) return false; const h = heute(ctx), s = plan(ctx, h.n).s; return s?.v != null && h.m >= s.v - 120 && h.m < s.v; },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, root = { containerBackground: { linear: [PETROL, PETROL] }, tint: HELL, color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL }, luft = Spacer({ minLength: 0 });
    if (ctx.state.st !== "da") return anfang(ctx, root, W, START);
    if (!ctx.state.a) return VStack(root, luft, t("Noch keine Daten", 17, "semibold", { minScale: 0.8 }), g("Öffne Sabrly einmal", 13), luft, leise("Aktualisieren", "neu"));
    const h = heute(ctx), D = { n: h.n, wt: (new Date(h.n * DAY).getUTCDay() + 6) % 7 };
    if (!hatPlan(ctx) && f === "small") return VStack(root, baender(BEISPIEL.map(P => ({ ...P, s: null })), W / 7, 12, 9), luft, t("Kein Schichtplan", 15, "semibold", { minScale: 0.8 }), g(zuEnde(ctx) ? ALT : "Trag ihn in Sabrly ein", 13, { lineLimit: 2, margin: { top: 2 } }), luft, leise("Aktualisieren", "neu"));
    const X = dran(ctx), P = X.P;
    if (f === "small") {
      const c = W / 5, T = Array.from({ length: 5 }, (_, i) => plan(ctx, P.n + 1 + i)), s = P.u ? null : P.s, ink = s ? TINTE : INK, oben = X.jetzt ? HStack({ spacing: 4 }, t("noch", 13, "semibold", { color: ink }), Text({ date: X.ms, style: "timer" }, { font: 13, weight: "semibold", color: ink, monospacedDigit: true, lineLimit: 1, fixedSize: true })) : t(X.morgen ? "Morgen" : "Heute", 13, "semibold", { color: ink });
      return VStack(root, ZStack({ align: "leading", width: W, height: 76 }, RoundedRectangle({ radius: "concentric", fill: s ? TON[s.c] ?? TON.t : LEISE, width: W, height: 76 }), VStack({ align: "leading", spacing: 0, padding: { leading: 12, trailing: 8 }, width: W, frameAlign: "leading" }, oben, t(name(P), 28, "bold", { color: ink, minScale: 0.5, accentable: true }), t(s ? (X.jetzt ? "bis " + hm(s.b) : zeiten(s)) : bisWann(ctx, P).replace(" einmal", ""), 13, "semibold", { color: ink, minScale: 0.7, monospacedDigit: true }))),
        luft, baender(T, c, 18, 9, "tag"));
    }
    // Die Woche als Dienstplan, darunter Training und Termine
    const plus = zeigt(ctx), mo = D.n - D.wt, wahl = () => rund(plus ? "caret-left" : "caret-right", plus ? "Diese Woche" : "Nächste Woche", "woche", KREIS), tage = n => WT.map((_, i) => plan(ctx, mo + n + i));
    const H = plan(ctx, D.n), heutig = X.jetzt ? P.s.n + " bis " + hm(P.s.b) : "Heute " + (H.u || (H.s ? H.s.n + (H.s.v == null ? "" : " ab " + hm(H.s.v)) : klein(H)));
    const kopf = n => (n ? "Nächste Woche" : hatPlan(ctx) ? heutig : zuEnde(ctx) ? ALT : "Kein Schichtplan"), heuteF = Y => ({ color: Y.n === D.n ? HELL : Y.n < D.n ? GRAY : INK });
    const zeichenT = (x, s) => Icon(x.v !== undefined || x.termin ? "push-pin" : x.fertig ? "check-circle" : x.lauf ? "person-simple-run" : "barbell", { font: s, style: "fill", color: x.fertig ? HELL : INK, label: x.n + (x.fertig ? ", erledigt" : "") });
    const brett = (n, w, hb, st) => { const c = w / 7, T = tage(n); return VStack({ align: "leading", spacing: 4 }, HStack({ spacing: 0 }, T.map(Y => t(WT[Y.i], 15, Y.n === D.n ? "bold" : "regular", { width: c, textAlign: "center", ...heuteF(Y) }))), baender(T, c, hb, st, "k"),
      HStack({ spacing: 0, height: 18 }, T.map(Y => HStack({ spacing: 2, width: c }, [...Y.E.map(e => ({ n: e.n, termin: true })), ...Y.L].slice(0, 2).map(x => zeichenT(x, 15)))))); };
    if (f === "medium") return VStack(root, HStack({ height: 32, ...LEFT }, t(kopf(plus), 17, "bold", { minScale: 0.7, accentable: true, ...LEFT }), wahl()), luft, brett(plus, W, 22, 11));
    // Größer: jeder Tag eine Zeile, rechts mit Namen, was ansteht
    const SPUR_ = 100, BAND = 62, zeile = (Y, hz) => { const ist = Y.n === D.n, F = { monospacedDigit: true, ...heuteF(Y) }, was = [...Y.E.map(e => (e.v ? e.v + " " : "") + e.n), ...Y.L.map(x => x.n)], alle = was.join(", "), text = alle.length > 34 && was.length > 1 ? was[0] + " +" + (was.length - 1) : alle, voll = Y.u || Y.s?.y === 3; return HStack({ spacing: 0, height: hz, ...LEFT }, t(WT[Y.i] + " " + +Y.d.slice(8), 15, ist ? "bold" : "regular", { width: 52, frameAlign: "leading", ...F }),
      ZStack({ align: "leading", width: SPUR_, height: 26 }, RoundedRectangle({ radius: 8, fill: ist ? "#FFFFFF52" : LEISE, width: SPUR_, height: 26 }), Y.s || Y.u ? ZStack({ width: voll ? SPUR_ : BAND, height: 26, offset: { x: voll ? 0 : Y.s.y * (SPUR_ - BAND) / 2, y: 0 } }, Y.u ? null : RoundedRectangle({ radius: 8, fill: TON[Y.s.c] ?? TON.t, width: voll ? SPUR_ : BAND, height: 26 }), t(name(Y), 15, "semibold", { color: Y.u ? INK : TINTE, minScale: 0.6, padding: { horizontal: 6 } })) : null),
      text ? t(text, text.length > 24 ? 13 : 15, "medium", { lineLimit: 2, lineGap: 0, padding: { leading: 10 }, ...LEFT, ...F }) : Spacer({ minLength: 0 }), Y.L.length && Y.L.every(x => x.fertig) ? Icon("check-circle", { font: 17, style: "fill", color: HELL, label: "Training erledigt" }) : null); };
    const woche = (n, hz, breit) => List({ id: "woche" + n, spacing: 0 }, Header({ height: 32, padding: { trailing: breit } }, t(kopf(n), 20, "bold", { minScale: 0.7, ...LEFT })), tage(n).map(Y => zeile(Y, hz))), neu = rund("arrow-clockwise", "Aktualisieren", "neu");
    const naechste = (w, hb, st) => VStack({ align: "leading", spacing: 6 }, HStack({ height: 32, ...LEFT }, t("Nächste Woche", 20, "bold")), brett(7, w, hb, st));
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 }, VStack({ spacing: 0, width: (W - 32) / 2, maxHeight: "infinity" }, woche(0, 40, 0)), ZStack({ align: "topTrailing", width: (W - 32) / 2 }, naechste((W - 32) / 2, 44, 80), neu));
    if (f === "extraLarge") return VStack(root, ZStack({ align: "topTrailing", height: 306 }, woche(0, 39, 40), neu), luft, naechste(W, 40, 26));
    return ZStack({ ...root, align: "topTrailing", frameAlign: "topTrailing" }, woche(plus, 40, 80), HStack({ spacing: 8 }, neu, wahl()));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const X = ctx.state.a && hatPlan(ctx) && dran(ctx); if (!X || !X.P.da) return Icon("calendar-blank", { font: 28, label: X ? "Heute kein Plan" : "Sabrly Schicht" }); const s = X.P.u ? null : X.P.s; return VStack({ spacing: 0 }, Icon(!s ? "coffee" : s.y === 2 ? "moon" : s.y === 1 ? "sun-horizon" : "sun", { font: 17, style: "fill" }), Text(name(X.P), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }), X.morgen ? Text("morgen", { font: 11, lineLimit: 1 }) : s?.v != null ? Text(hm(X.jetzt ? s.b : s.v), { font: 11, monospacedDigit: true, lineLimit: 1 }) : null); },
    rectangular: ctx => {
      const L = { font: 15, lineLimit: 1, minScale: 0.7 }, V = (...x) => VStack({ align: "leading", spacing: 0, ...LEFT }, x); if (!ctx.state.a) return V(Text("Sabrly Schicht", { ...L, weight: "semibold" }), Text(ctx.state.st === "da" ? "Öffne Sabrly einmal" : "Nicht verbunden", L)); if (!hatPlan(ctx)) return V(Text("Sabrly Schicht", { ...L, weight: "semibold" }), Text(zuEnde(ctx) ? ALT : "Kein Schichtplan", L));
      const X = dran(ctx), P = X.P, M = plan(ctx, P.n + 1), s = P.u ? null : P.s, was = [...P.E.map(e => (e.v ? e.v + " " : "") + e.n), ...P.L.filter(x => !x.fertig).map(x => x.n)][0], b = !s ? bisWann(ctx, P) : M.da ? (X.morgen ? WT[M.i] : "Morgen") + " " + klein(M) : "";
      return V(Text((X.jetzt ? "" : X.morgen ? "Morgen " : "Heute ") + (s ? s.n : klein(P)) + (X.jetzt ? " bis " + hm(s.b) : s?.v != null ? " ab " + hm(s.v) : ""), { ...L, weight: "semibold" }), b ? Text(b, L) : null, was ? Text(was, L) : null);
    },
    inline: ctx => { if (!ctx.state.a || !hatPlan(ctx)) return Text("Sabrly Schicht"); const X = dran(ctx), s = X.P.u ? null : X.P.s; return Text((X.jetzt ? "" : X.morgen ? "Morgen " : "Heute ") + (s ? s.n : klein(X.P)) + (X.jetzt ? " bis " + hm(s.b) : s?.v != null ? " ab " + hm(s.v) : ""), { lineLimit: 1 }); },
  },
};
