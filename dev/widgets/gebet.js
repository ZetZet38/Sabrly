// SABRLY GEBET: welches Gebet jetzt dran ist und wie lange noch, die sechs Zeiten von heute (fünf Gebete und der Sonnenaufgang) auf dem Lauf der Sonne, jedes Gebet direkt abhakbar.
// Quelle: dev/widgets/gebet.js im Sabrly-Repo, gebaut mit dev/widgets/bauen.mjs. Zeiten, Haken und Wertung kommen aus Sabrly.
/* TEIL verbindung */
/* TEIL grund */
/* TEIL gebetstag */

// Aus dem Auszug bleibt nur, was dieses Widget braucht
const kurz = a => ({ ds: a.ds ?? 0, ...gebetKurz(a), h: a.h.filter(x => !x.w && x.i !== a.p?.h).map(x => ({ i: x.i, g: x.g, l: x.l ? 1 : 0, d: x.d ?? null, s: x.s })), v: Object.fromEntries(Object.keys(a.d).sort().slice(-2).map(d => [d, a.d[d].h ?? {}])) }), noetig = ["ph", 9];
const zurueck = ctx => { const z = ctx.state.z; if (!z || ctx.now - z.at >= 10 * MIN) return null; const x = tag(ctx, z.n, 0)?.items[z.i]; return x?.st === "done" && x.m === z.m ? z : null; };
// Pünktlichkeit 0–100, dieselbe Wertung wie pScore() in Sabrly
const lin = (x, a, b, p, q) => (b <= a ? q : p + (q - p) * Math.min(1, Math.max(0, (x - a) / (b - a))));
const punkte = (z, x) => {
  if (x.st === "miss") return 0; if (x.st !== "done") return null; if (x.mo) return 100; const m = x.m; if (m == null || m < x.s) return 10;
  if (x.i === 0) return m >= z.S ? 10 : m < z.S - 40 ? lin(m, z.F, z.S - 40, 50, 100) : m < z.S - 10 ? 100 : lin(m, z.S - 10, z.S, 100, 20);
  if (x.i === 4) { const L = z.F2 - z.M; return m < z.M + L / 2 ? lin(m, z.I, z.M + L / 2, 100, 20) : m < z.M + 2 * L / 3 ? 20 : 10; }
  return m >= x.e ? 10 : lin(m, x.s, x.e, 100, 20);
};
const schnitt = L => { const W = L.filter(v => v !== null); return W.length ? Math.round(W.reduce((a, b) => a + b, 0) / W.length) : null; };
// Offene Habits von heute (täglich, ohne Gebete)
const offeneHabits = ctx => {
  const a = ctx.state.a, w = tagAb(ctx.now, a.ds, ctx.timeZone), d = isoOf(w.n), wt = (new Date(w.n * DAY).getUTCDay() + 6) % 7, v = a.v[d] ?? {};
  const wert = x => { if (x.l) { const on = new Set(Array.isArray(v[x.i]) ? v[x.i] : []); for (let i = 0; i < x.g; i++) { const o = ctx.state.o["h_" + d + "_" + x.i + "#" + i]; if (o) o.v ? on.add(i) : on.delete(i); } return on.size; } const o = ctx.state.o["h_" + d + "_" + x.i]; return Number(o ? o.v : v[x.i]) || 0; };
  const L = a.h.filter(x => x.s <= d && (!x.d || x.d.includes(wt))); return { alle: L.length, offen: L.filter(x => wert(x) < x.g).length };
};

// Eine Station: Gold mit Haken = gebetet (Kuppel = in der Moschee), weißer Ring = jetzt, dünner Ring = noch nachtragbar, Punkt = kommt noch
const HAKEN = [["M", 0.3, 0.52], ["L", 0.44, 0.66], ["L", 0.71, 0.37]];
const kreis = (x, d) => ZStack({ width: d, height: d }, x.st === "done" ? [Circle({ fill: GOLD, width: d, height: d }), x.mo && d >= 28 ? Icon("mosque", { font: d >= 34 ? 17 : 15, style: "fill", color: TIEF }) : d >= 16 ? Path({ d: HAKEN, width: d, height: d, stroke: TIEF, lineWidth: d >= 28 ? 3 : 2, lineCap: "round", lineJoin: "round" }) : null]
  : x.st === "wait" ? Circle({ fill: "#FFFFFFA6", width: Math.round(d * 0.34), height: Math.round(d * 0.34) }) : Circle({ stroke: x.st === "now" ? INK : "#FFFFFF80", lineWidth: x.st === "now" ? 3 : 2, width: d - 3, height: d - 3 }));
// Ohne Farbe für den Sperrbildschirm: gefüllt = gebetet, Ring = jetzt, blasser Ring = noch nachtragbar
const kreisM = (x, d) => ZStack({ width: d, height: d }, x.st === "done" ? Circle({ fill: INK, width: d, height: d }) : x.st === "wait" ? Circle({ fill: INK, opacity: 0.6, width: 5, height: 5 }) : Circle({ stroke: INK, opacity: x.st === "now" ? 1 : 0.55, lineWidth: x.st === "now" ? 3 : 2, width: d - 3, height: d - 3 }));
const sagt = x => x.st === "sonne" ? "Sonnenaufgang " + hm(x.s) : x.name + { done: ", gebetet", now: " abhaken", miss: " nachtragen", wait: ", kommt noch" }[x.st];
// Der Sonnenaufgang als Station auf der Bahn: kein Gebet, darum ohne Kreis und ohne Haken. Gold, sobald die Sonne da ist
const sonne = T => ({ i: "S", n: T.n, s: T.z.S, st: "sonne", da: T.m >= T.z.S, name: "Sonne" }), sechs = T => [T.items[0], sonne(T), ...T.items.slice(1)];
const sonnenbild = (x, d) => ZStack({ width: d, height: d }, Icon("sun-horizon", { font: 28, style: "fill", color: x.da ? GOLD : "#FFFFFFA6" }));
// Die Gebetsbahn: die Stationen auf dem Lauf der Sonne, die goldene Linie reicht bis jetzt. Mit namen sind es alle sechs Zeiten, und jede Spalte samt Name und Uhrzeit ist die Tippfläche
const FUENF = [0.8, 0.12, 0, 0.42, 1], SECHS = [1, 0.56, 0, 0.16, 0.6, 1];
const bahn = (T, w, d, hub, { namen, gold = -1, mono } = {}) => {
  const L = namen ? sechs(T) : T.items, Z = L.length, HOCH = namen ? SECHS : FUENF, STEIL = HOCH.map((y, i) => (i === 0 ? (namen ? -0.5 : -0.9) : i === Z - 1 ? (namen ? 0.4 : 0.7) : (HOCH[i + 1] - HOCH[i - 1]) / 2));
  const c = w / Z, h = d + hub, rad = x => (x.st === "wait" ? d * 0.17 : d / 2) + Math.min(4, c * 0.08), spur = [], golden = [], r3 = v => Math.round(v * 1000) / 1000;
  // Stück i der glatten Linie von u bis v (0…1), als Bezier in Anteilen von w und h
  const stueck = (i, u, v) => { const H = y => (d / 2 + hub * y) / h, a = HOCH[i], b = a + STEIL[i] / 3, q = HOCH[i + 1], p = q - STEIL[i + 1] / 3, m = (A, B, k) => A + (B - A) * k, an = (e, k, l) => m(m(m(a, b, e), m(b, p, e), k), m(m(b, p, e), m(p, q, e), k), l), X = k => r3((i + 0.5 + k) / Z);
    return [["M", X(u), r3(H(an(u, u, u)))], ["C", X(u + (v - u) / 3), r3(H(an(u, u, v))), X(u + (v - u) * 2 / 3), r3(H(an(u, v, v))), X(v), r3(H(an(v, v, v)))]]; };
  for (let i = 0; i < Z - 1; i++) {
    const a = L[i], b = L[i + 1], von = rad(a) / c, bis = 1 - rad(b) / c, u = von + (bis - von) * Math.min(1, Math.max(0, (T.m - a.s) / (b.s - a.s)));
    spur.push(...stueck(i, von, bis)); if (T.m > a.s) golden.push(...stueck(i, von, u));
  }
  const linie = (p, stroke) => (p.length ? Path({ d: p, width: w, height: h, stroke, lineWidth: 3, lineCap: "round" }) : null);
  const spalte = (x, k) => { const V = VStack({ spacing: 4, width: c }, VStack({ spacing: 0, height: h, padding: { top: hub * HOCH[k] } }, x.st === "sonne" ? sonnenbild(x, d) : (mono ? kreisM : kreis)(x, d), Spacer({ minLength: 0 })), namen ? t(x.name, 13, x.i === gold ? "semibold" : "regular", { color: x.i === gold ? GOLD : GRAY, ...(x.name.length > 8 ? { minScale: 0.6 } : { fixedSize: true, margin: { horizontal: -3 } }) }) : null, namen ? t(hm(x.s), 13, "semibold", { color: x.i === gold ? GOLD : INK, monospacedDigit: true }) : null);
    return namen && (x.st === "now" || x.st === "miss") ? Button({ action: "tick", args: { n: x.n, i: x.i }, label: sagt(x) }, V) : V; };
  return ZStack({ align: "topLeading", width: w, label: L.map(sagt).join(", ") }, linie(spur, mono ? { color: INK, opacity: 0.25 } : SPUR), linie(golden, mono ? INK : GOLD), HStack({ spacing: 0, align: "top" }, L.map(spalte)));
};
const LEERTAG = { m: 0, items: [0, 1, 2, 3, 4].map(i => ({ i, s: i + 1, st: "wait", name: "" })) };
const wann = s => (s.held.jetzt ? "Jetzt bis " : "Ab ") + hm(s.held.at);

const START = { name: "Sabrly Gebet", satz: "Gebete sehen und hier abhaken", kurz: "Hier abhaken", bild: (w, f) => bahn(LEERTAG, w, ...({ small: [24, 10], medium: [20, 4], large: [50, 20], extraWide: [60, 90] }[f] ?? [50, 90])) };

widget = {
  layout: 2,
  initialState: LEER,
  leftOut: { small: ["neu"] },
  refreshMinutes: 30,
  async load(ctx) { await holen(ctx, kurz); },
  actions: {
    ...verbinden,
    async neu(ctx) { await widget.load(ctx); },
    // Ohne args (Kontrollzentrum) gilt das zuletzt begonnene Gebet. Ein abgehaktes bleibt abgehakt
    async tick(ctx, args) {
      const w = wand(ctx.now, ctx.timeZone), s = stand(ctx), n = args?.n ?? s?.n; if (ctx.state.st !== "da" || !s || n > w.n || n < w.n - 1) return;
      const T = tag(ctx, n, w.m + (w.n - n) * 1440), x = args ? T?.items[args.i] : T.items.filter(y => y.st !== "wait").at(-1); if (x?.st !== "now" && x?.st !== "miss") return;
      ctx.state.z = { n, i: x.i, m: T.m, at: ctx.now }; await haken(ctx, "p_" + T.d + "_" + x.i, { v: 1, m: T.m });
    },
    async zurueck(ctx) { const z = zurueck(ctx); if (!z) return; ctx.state.z = null; await haken(ctx, "p_" + isoOf(z.n) + "_" + z.i, { v: 0, m: z.m }); },
  },
  // Ein Bild je Wechsel: Beginn und Ende jedes Gebets, Sonnenaufgang, Tagesbeginn und das Ende von „Rückgängig“
  timeline(ctx) {
    const a = ctx.state.a, L = ctx.state.z ? [ctx.state.z.at + 10 * MIN] : [], heute = wand(ctx.now, ctx.timeZone).n; if (!a?.p) return [];
    for (let n = heute - 1; n < heute + 3; n++) { const T = tag(ctx, n, 0); L.push(zeitpunkt(n, a.ds * 60, ctx.timeZone) + 1000); if (T) for (const x of T.items) L.push(zeitpunkt(n, x.s, ctx.timeZone) + 1000, zeitpunkt(n, x.e, ctx.timeZone) + 1000); }
    return [...new Set(L)].filter(at => at > ctx.now + 1000).sort((x, y) => x - y).slice(0, 12).map(at => ({ at, state: {} }));
  },
  relevantNow(ctx) { const s = stand(ctx); return !!s?.now && (s.m - s.now.s < 30 || s.now.e - s.m < 45); },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, s = stand(ctx), c = s?.nacht ? NACHT : TAG, wide = f === "extraWide", xl = f === "extraLarge";
    const root = { containerBackground: { linear: [c, c] }, tint: GOLD, color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL };
    if (ctx.state.st !== "da") return anfang(ctx, root, W, START);
    if (!s) return VStack(root, bahn(LEERTAG, Math.min(W, 335), f === "small" ? 24 : 34, f === "small" ? 10 : 14), Spacer({ minLength: 0 }), t("Keine Gebetszeiten", f === "small" ? 13 : 17, "semibold"), g("Öffne Sabrly einmal", 13, { margin: { top: 4 } }), Spacer({ minLength: 0 }), leise("Aktualisieren", "neu"));
    const z = zurueck(ctx), eck = z ? rund("arrow-u-up-left", "Rückgängig", "zurueck", KREIS) : rund("arrow-clockwise", "Aktualisieren", "neu");
    const name = (font) => t(s.held.name, font, "bold", { minScale: 0.6, accentable: true });
    if (f === "small") {   // Gibt es nichts abzuhaken, bekommt die Bahn den Platz des Knopfs
      const taste = s.now ? knopf("Gebetet", "tick", {}, { n: s.n, i: s.now.i }) : z ? leise("Rückgängig", "zurueck") : s.offen ? leise(s.offen.name + " gebetet", "tick", { n: s.n, i: s.offen.i }) : null, luft = Spacer({ minLength: 0 });
      return VStack(root, taste ? null : g(wann(s), 13), name(28), rest(s), luft, bahn(s, W, 16, taste ? 5 : 16), taste ? luft : null, taste);
    }
    if (f === "medium") return VStack(root, HStack({ spacing: 10, height: 34, ...LEFT }, name(28), rest(s), Spacer({ minLength: 0 }), eck), Spacer({ minLength: 0 }), bahn(s, W, 30, 11, { namen: true, gold: s.held.i }));
    // Ab Large: die letzten Tage in denselben Spalten, dazu wie pünktlich
    const w = wide ? (W - 32) / 2 : W, gut = 24, b = w - gut, tage = n => Array.from({ length: n }, (_, k) => tag(ctx, s.n - 1 - k, 9999) ?? { ...LEERTAG, n: s.n - 1 - k });
    const kopf = VStack({ align: "leading", spacing: 2, ...LEFT }, HStack({ height: 32, ...LEFT }, g(wann(s)), Spacer({ minLength: 0 }), wide ? null : eck), HStack({ spacing: 10, align: "baseline" }, name(34), rest(s, 17)));
    const zeile = (T, h, d) => HStack({ spacing: 0, height: h }, g(tagName(T.n), 13, { width: gut, frameAlign: "leading" }), [T.items[0], null, ...T.items.slice(1)].map(x => (x ? ZStack({ width: b / 6, label: sagt(x) }, kreis(x, d)) : Spacer({ width: b / 6 }))));
    const titel = (L, recht) => { const p = schnitt(L.flatMap(T => (T.z ? T.items.map(x => punkte(T.z, x)) : []))); return HStack({ height: 24, ...LEFT }, t("Letzte " + L.length + " Tage", 15, "semibold"), Spacer({ minLength: 0 }), recht ?? g(p === null ? "" : p + " % pünktlich", 13)); };
    const liste = (n, h, d, recht) => { const L = tage(n); return VStack({ align: "leading", spacing: 0 }, titel(L, recht), L.map(T => zeile(T, h, d))); };
    const oben = (d, hub) => HStack({ spacing: 0 }, Spacer({ width: gut }), bahn(s, b, d, hub, { namen: true, gold: s.held.i }));
    // Je Gebet: wie pünktlich in den letzten 7 Tagen
    const balken = h => { const L = tage(7); return VStack({ align: "leading", spacing: 4 }, t("Pünktlich je Gebet", 15, "semibold", { height: 24 }), HStack({ spacing: 0, align: "bottom" }, Spacer({ width: gut }), [0, null, 1, 2, 3, 4].map(i => { if (i === null) return Spacer({ width: b / 6 }); const p = schnitt(L.map(T => (T.z ? punkte(T.z, T.items[i]) : null))); return VStack({ spacing: 4, width: b / 6 }, ZStack({ align: "bottom", frameAlign: "bottom", width: 14, height: h, clip: "capsule", background: "#FFFFFF33" }, Rectangle({ fill: GOLD, width: 14, height: Math.round(h * (p ?? 0) / 100) })), t(p === null ? "–" : p + " %", 13, "semibold", { monospacedDigit: true })); }))); };
    if (wide) return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, kopf, Spacer({ minLength: 0 }), oben(30, 30), Spacer({ minLength: 0 }), balken(44)), VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, HStack({ align: "top", height: 32, ...LEFT }, Spacer({ minLength: 0 }), z ? eck : rund("arrow-clockwise", "Aktualisieren", "neu", { frameAlign: "topTrailing" })), liste(7, 36, 20)));
    if (xl) return VStack(root, kopf, Spacer({ minLength: 0 }), oben(30, 32), Spacer({ minLength: 0 }), liste(7, 24, 16), Spacer({ minLength: 0 }), balken(52));
    return VStack(root, kopf, Spacer({ minLength: 0 }), oben(30, 18), Spacer({ minLength: 0 }), liste(5, 22, 14));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    // Wie das kleine Widget: Name, wie lange noch und die Gebetsbahn, rund als Ring um den Namen, der mit der Zeit kürzer wird
    circular: ctx => { const s = stand(ctx); if (!s) return Icon("mosque", { font: 28, label: "Sabrly Gebet" }); const x = s.now, teil = x ? Math.min(1, Math.max(0.02, (x.e - s.m) / (x.e - x.s))) : 1; return ZStack({ width: 58, height: 58, label: s.held.name + (x ? " bis " : " ab ") + hm(s.held.at) }, Circle({ stroke: INK, lineWidth: 5, width: 52, height: 52, opacity: 0.25 }), x ? Circle({ trim: [0, teil], rotation: -90, stroke: INK, lineWidth: 5, lineCap: "round", width: 52, height: 52 }) : null,
      VStack({ spacing: 0, width: 40 }, Text(s.held.name, { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6 }), Text(hm(s.held.at), { font: 13, monospacedDigit: true, lineLimit: 1, minScale: 0.8 }))); },
    rectangular: ctx => { const s = stand(ctx), L = { font: 15, lineLimit: 1 }; if (!s) return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Sabrly Gebet", { ...L, weight: "semibold" }), Text(ctx.state.st === "da" ? "Öffne Sabrly einmal" : "Nicht verbunden", L));
      const h = offeneHabits(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, HStack({ spacing: 4 }, Text(s.held.name, { ...L, weight: "semibold", minScale: 0.7 }), Text(s.held.jetzt ? "noch" : "in", L), Text({ date: s.held.ms, style: "timer" }, { ...L, monospacedDigit: true, fixedSize: true })), bahn(s, 148, 14, 5, { mono: true }),
        Text(!h.alle ? s.zahl + " von 5 Gebeten" : h.offen ? h.offen + (h.offen === 1 ? " Habit offen" : " Habits offen") : "Alle Habits fertig", L)); },
    inline: ctx => { const s = stand(ctx); return Text(s ? s.held.name + (s.held.jetzt ? " bis " : " ab ") + hm(s.held.at) : "Sabrly Gebet"); },
  },
  control: ctx => { const s = stand(ctx); return { title: "Gebet abhaken", value: s ? s.zahl + " von 5" : "Sabrly", icon: "check", action: "tick" }; },
};
