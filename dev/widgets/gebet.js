// SABRLY GEBET: welches Gebet jetzt dran ist und wie lange noch, die fünf Gebete von heute auf dem Sonnenbogen, jedes direkt abhakbar.
// Quelle: dev/widgets/gebet.js im Sabrly-Repo, gebaut mit dev/widgets/bauen.mjs. Zeiten, Haken und Wertung kommen aus Sabrly.
/* VERBINDUNG */

const MIN = 60000, DAY = 86400000, FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const TAG = { light: "#0A6B3A", dark: "#074226" }, NACHT = { light: "#074A2B", dark: "#05301D" }, INK = "#FFFFFF", GRAY = "#FFFFFFD0", GOLD = "#F0CE86", TIEF = "#06361F", SPUR = "#FFFFFF47";
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const wand = (ms, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(ms))) p[type] = +value; return { n: dayAt(p.year, p.month, p.day), m: p.hour * 60 + p.minute, utc: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) }; };
const isoOf = n => new Date(n * DAY).toISOString().slice(0, 10), tagName = n => formatOf("de-DE", { weekday: "short", timeZone: "UTC" }).format(new Date(n * DAY)).replace(".", "");
const zeitpunkt = (n, m, zone) => { const noon = n * DAY + 720 * MIN; return n * DAY - (wand(noon, zone).utc - noon) + m * MIN; };   // Minute m des Tages n auf der Wanduhr
const hm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");

const t = (s, font = 15, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const g = (s, font = 15, o = {}) => t(s, font, "regular", { color: GRAY, ...o });
const knopf = (label, action, o = {}, args) => Button({ action, args }, t(label, 15, "semibold", { color: TIEF, minScale: 0.8, background: INK, clip: "capsule", height: 36, padding: { horizontal: 12 }, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 }, ...o }));
const leise = (label, action, args) => Button({ action, args }, t(label, 13, "semibold", { minScale: 0.8, clip: "capsule", height: 36, padding: { horizontal: 12 }, maxWidth: "infinity", border: { color: "#FFFFFF66", width: 1 }, margin: { horizontal: -4, bottom: -4 } }));
const rund = (icon, label, action, o = {}) => Button({ action }, Icon(icon, { label, font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing", ...o }));

// Aus dem Auszug bleibt nur, was dieses Widget braucht
const kurz = a => {
  const p = a.p, tage = p ? Object.keys(p.z).sort().slice(0, 26) : [];
  return { ds: a.ds ?? 0, p: p ? { b: p.b, s: p.s, l: p.l, z: Object.fromEntries(tage.map(d => [d, p.z[d]])) } : null,
    g: Object.fromEntries(tage.filter(d => a.d[d]).map(d => [d, { on: a.d[d].h?.[p.h] ?? [], pt: a.d[d].pt ?? {}, pm: a.d[d].pm ?? {} }])),
    h: a.h.filter(x => !x.w && x.i !== p?.h).map(x => ({ i: x.i, g: x.g, l: x.l ? 1 : 0, d: x.d ?? null, s: x.s })), v: Object.fromEntries(Object.keys(a.d).sort().slice(-2).map(d => [d, a.d[d].h ?? {}])) };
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
  const a = ctx.state.a, w = wand(ctx.now - a.ds * 60 * MIN, ctx.timeZone), d = isoOf(w.n), wt = (new Date(w.n * DAY).getUTCDay() + 6) % 7, v = a.v[d] ?? {};
  const wert = x => { if (x.l) { const on = new Set(Array.isArray(v[x.i]) ? v[x.i] : []); for (let i = 0; i < x.g; i++) { const o = ctx.state.o["h_" + d + "_" + x.i + "#" + i]; if (o) o.v ? on.add(i) : on.delete(i); } return on.size; } const o = ctx.state.o["h_" + d + "_" + x.i]; return Number(o ? o.v : v[x.i]) || 0; };
  const L = a.h.filter(x => x.s <= d && (!x.d || x.d.includes(wt))); return { alle: L.length, offen: L.filter(x => wert(x) < x.g).length };
};

// Eine Station: Gold mit Haken = gebetet (Kuppel = in der Moschee), weißer Ring = jetzt, dünner Ring = noch nachtragbar, Punkt = kommt noch
const HAKEN = [["M", 0.3, 0.52], ["L", 0.44, 0.66], ["L", 0.71, 0.37]];
const kreis = (x, d) => ZStack({ width: d, height: d }, x.st === "done" ? [Circle({ fill: GOLD, width: d, height: d }), x.mo && d >= 34 ? Icon("mosque", { font: 17, style: "fill", color: TIEF }) : d >= 16 ? Path({ d: HAKEN, width: d, height: d, stroke: TIEF, lineWidth: d >= 34 ? 3 : 2, lineCap: "round", lineJoin: "round" }) : null]
  : x.st === "wait" ? Circle({ fill: "#FFFFFFA6", width: Math.round(d * 0.34), height: Math.round(d * 0.34) }) : Circle({ stroke: x.st === "now" ? INK : "#FFFFFF80", lineWidth: x.st === "now" ? 3 : 2, width: d - 3, height: d - 3 }));
const sagt = x => x.name + { done: ", gebetet", now: " abhaken", miss: " nachtragen", wait: ", kommt noch" }[x.st];
// Die Gebetsbahn: fünf Stationen auf dem Sonnenbogen, die goldene Linie reicht bis jetzt. Mit namen ist jede Spalte samt Name und Uhrzeit die Tippfläche
const HOCH = [0.8, 0.12, 0, 0.42, 1], STEIL = HOCH.map((y, i) => (i === 0 ? -0.9 : i === 4 ? 0.7 : (HOCH[i + 1] - HOCH[i - 1]) / 2));
const bahn = (T, w, d, hub, { namen, gold = -1 } = {}) => {
  const c = w / 5, h = d + hub, rad = x => (x.st === "wait" ? d * 0.17 : d / 2) + Math.min(4, c * 0.08), spur = [], golden = [], r3 = v => Math.round(v * 1000) / 1000;
  // Stück i der glatten Linie von u bis v (0…1), als Bezier in Anteilen von w und h
  const stueck = (i, u, v) => { const H = y => (d / 2 + hub * y) / h, a = HOCH[i], b = a + STEIL[i] / 3, q = HOCH[i + 1], p = q - STEIL[i + 1] / 3, m = (A, B, k) => A + (B - A) * k, an = (e, k, l) => m(m(m(a, b, e), m(b, p, e), k), m(m(b, p, e), m(p, q, e), k), l), X = k => r3((i + 0.5 + k) / 5);
    return [["M", X(u), r3(H(an(u, u, u)))], ["C", X(u + (v - u) / 3), r3(H(an(u, u, v))), X(u + (v - u) * 2 / 3), r3(H(an(u, v, v))), X(v), r3(H(an(v, v, v)))]]; };
  for (let i = 0; i < 4; i++) {
    const a = T.items[i], b = T.items[i + 1], von = rad(a) / c, bis = 1 - rad(b) / c, u = von + (bis - von) * Math.min(1, Math.max(0, (T.m - a.s) / (b.s - a.s)));
    spur.push(...stueck(i, von, bis)); if (T.m > a.s) golden.push(...stueck(i, von, u));
  }
  const linie = (p, stroke) => (p.length ? Path({ d: p, width: w, height: h, stroke, lineWidth: 3, lineCap: "round" }) : null);
  const spalte = x => { const V = VStack({ spacing: 4, width: c }, VStack({ spacing: 0, height: h, padding: { top: hub * HOCH[x.i] } }, kreis(x, d), Spacer({ minLength: 0 })), namen ? t(x.name, 13, x.i === gold ? "semibold" : "regular", { color: x.i === gold ? GOLD : GRAY, minScale: 0.8 }) : null, namen ? t(hm(x.s), 13, "semibold", { color: x.i === gold ? GOLD : INK, monospacedDigit: true }) : null);
    return namen && (x.st === "now" || x.st === "miss") ? Button({ action: "tick", args: { n: x.n, i: x.i }, label: sagt(x) }, V) : V; };
  return ZStack({ align: "topLeading", width: w, label: T.items.map(sagt).join(", ") }, linie(spur, SPUR), linie(golden, GOLD), HStack({ spacing: 0, align: "top" }, T.items.map(spalte)));
};
const LEERTAG = { m: 0, items: [0, 1, 2, 3, 4].map(i => ({ i, s: i + 1, st: "wait", name: "" })) };
const rest = (s, font = 15) => HStack({ spacing: 4 }, g(s.held.jetzt ? "noch" : "in", font), Text({ date: s.held.ms, style: "timer" }, { font, weight: "semibold", color: GOLD, monospacedDigit: true, lineLimit: 1, fixedSize: true }));
const wann = s => (s.held.jetzt ? "Jetzt bis " : "Ab ") + hm(s.held.at);
const KREIS = { color: INK, frameAlign: "center", clip: "circle", border: { color: "#FFFFFF66", width: 1 } };

// Vor dem Verbinden: einladen, dann den Code zeigen
const anfang = (ctx, root, W) => {
  const f = ctx.family, s = ctx.state, klein = f === "small", gross = f !== "small" && f !== "medium", w = Math.min(W, 335), code = s.st === "code", teil = s.code.slice(0, 4) + " " + s.code.slice(4);
  const schritt = (n, a) => HStack({ spacing: 12, height: 32, ...LEFT }, ZStack({ width: 28, height: 28 }, Circle({ fill: "#FFFFFF26", width: 28, height: 28 }), t(n, 13, "semibold")), t(a, 15));
  const schritte = VStack({ align: "leading", spacing: 8, width: w }, schritt(1, "Hier auf „Verbinden“ tippen"), schritt(2, "Code in Sabrly eingeben"), schritt(3, "Hier bestätigen"));
  const kopf = code ? VStack({ align: "leading", spacing: 2 }, g(s.note || (klein ? "Sabrly-Code" : "Code für Sabrly"), klein ? 13 : 15), klein ? HStack({ spacing: 0, ...LEFT }, VStack({ align: "leading", spacing: 0 }, t(s.code.slice(0, 4), 28, "bold", { design: "monospaced" }), t(s.code.slice(4), 28, "bold", { design: "monospaced" })), Spacer({ minLength: 0 }), rund("arrow-clockwise", "Neuer Code", "neuerCode")) : HStack(LEFT, t(teil, gross ? 34 : 28, "bold", { design: "monospaced" }), Spacer({ minLength: 0 }), rund("arrow-clockwise", "Neuer Code", "neuerCode")), klein ? null : g("In Sabrly: Einstellungen, dann Widgets", 13, { margin: { top: 4 } }))
    : VStack({ align: "leading", spacing: klein ? 4 : 2 }, t("Sabrly Gebet", klein ? 17 : 28, "bold"), g(s.note || (klein ? "Hier abhaken" : "Gebete sehen und hier abhaken"), 15, { minScale: 0.8 }));
  const unten = code ? knopf(klein ? "Eingegeben" : "Code eingegeben", "fertig") : knopf("Verbinden", "verbinden"), bild = (d, hub) => bahn(LEERTAG, w, d, hub);
  if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, bild(60, 90), Spacer({ minLength: 0 }), kopf, Spacer({ minLength: 0 }), unten), VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, Spacer({ minLength: 0 }), schritte, Spacer({ minLength: 0 })));
  if (gross) return VStack(root, bild(50, f === "large" ? 20 : 90), Spacer({ minLength: 0 }), kopf, Spacer({ minLength: 0 }), f === "large" && code ? null : schritte, Spacer({ minLength: 0 }), unten);
  return VStack(root, code ? null : bild(klein ? 24 : 20, klein ? 10 : 4), code ? null : Spacer({ minLength: 0 }), kopf, Spacer({ minLength: klein ? 0 : 8 }), unten);
};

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
    if (ctx.state.st !== "da") return anfang(ctx, root, W);
    if (!s) return VStack(root, bahn(LEERTAG, Math.min(W, 335), f === "small" ? 24 : 34, f === "small" ? 10 : 14), Spacer({ minLength: 0 }), t("Keine Gebetszeiten", f === "small" ? 13 : 17, "semibold"), g("Öffne Sabrly einmal", 13, { margin: { top: 4 } }), Spacer({ minLength: 0 }), leise("Aktualisieren", "neu"));
    const z = zurueck(ctx), eck = z ? rund("arrow-u-up-left", "Rückgängig", "zurueck", KREIS) : rund("arrow-clockwise", "Aktualisieren", "neu");
    const name = (font) => t(s.held.name, font, "bold", { minScale: 0.6, accentable: true });
    if (f === "small") {   // Gibt es nichts abzuhaken, bekommt die Bahn den Platz des Knopfs
      const taste = s.now ? knopf("Gebetet", "tick", {}, { n: s.n, i: s.now.i }) : z ? leise("Rückgängig", "zurueck") : s.offen ? leise(s.offen.name + " gebetet", "tick", { n: s.n, i: s.offen.i }) : null, luft = Spacer({ minLength: 0 });
      return VStack(root, taste ? null : g(wann(s), 13), name(28), rest(s), luft, bahn(s, W, 16, taste ? 5 : 16), taste ? luft : null, taste);
    }
    if (f === "medium") return VStack(root, HStack({ spacing: 10, height: 34, ...LEFT }, name(28), rest(s), Spacer({ minLength: 0 }), eck), Spacer({ minLength: 0 }), bahn(s, W, 34, 7, { namen: true, gold: s.held.i }));
    // Ab Large: die letzten Tage in denselben Spalten, dazu wie pünktlich
    const w = wide ? (W - 32) / 2 : W, gut = 32, b = w - gut, tage = n => Array.from({ length: n }, (_, k) => tag(ctx, s.n - 1 - k, 9999) ?? { ...LEERTAG, n: s.n - 1 - k });
    const kopf = VStack({ align: "leading", spacing: 2, ...LEFT }, HStack({ height: 32, ...LEFT }, g(wann(s)), Spacer({ minLength: 0 }), wide ? null : eck), HStack({ spacing: 10, align: "baseline" }, name(34), rest(s, 17)));
    const zeile = (T, h, d) => HStack({ spacing: 0, height: h }, g(tagName(T.n), 13, { width: gut, frameAlign: "leading" }), T.items.map(x => ZStack({ width: b / 5, label: sagt(x) }, kreis(x, d))));
    const titel = (L, recht) => { const p = schnitt(L.flatMap(T => (T.z ? T.items.map(x => punkte(T.z, x)) : []))); return HStack({ height: 24, ...LEFT }, t("Letzte " + L.length + " Tage", 15, "semibold"), Spacer({ minLength: 0 }), recht ?? g(p === null ? "" : p + " % pünktlich", 13)); };
    const liste = (n, h, d, recht) => { const L = tage(n); return VStack({ align: "leading", spacing: 0 }, titel(L, recht), L.map(T => zeile(T, h, d))); };
    const oben = (d, hub) => HStack({ spacing: 0 }, Spacer({ width: gut }), bahn(s, b, d, hub, { namen: true, gold: s.held.i }));
    // Je Gebet: wie pünktlich in den letzten 7 Tagen
    const balken = h => { const L = tage(7); return VStack({ align: "leading", spacing: 4 }, t("Pünktlich je Gebet", 15, "semibold", { height: 24 }), HStack({ spacing: 0, align: "bottom" }, Spacer({ width: gut }), [0, 1, 2, 3, 4].map(i => { const p = schnitt(L.map(T => (T.z ? punkte(T.z, T.items[i]) : null))); return VStack({ spacing: 4, width: b / 5 }, ZStack({ align: "bottom", frameAlign: "bottom", width: 14, height: h, clip: "capsule", background: "#FFFFFF33" }, Rectangle({ fill: GOLD, width: 14, height: Math.round(h * (p ?? 0) / 100) })), t(p === null ? "–" : p + " %", 13, "semibold", { monospacedDigit: true })); }))); };
    if (wide) return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, kopf, Spacer({ minLength: 0 }), oben(36, 24), Spacer({ minLength: 0 }), balken(44)), VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, HStack({ align: "top", height: 32, ...LEFT }, Spacer({ minLength: 0 }), z ? eck : rund("arrow-clockwise", "Aktualisieren", "neu", { frameAlign: "topTrailing" })), liste(7, 36, 20)));
    if (xl) return VStack(root, kopf, Spacer({ minLength: 0 }), oben(36, 24), Spacer({ minLength: 0 }), liste(7, 24, 16), Spacer({ minLength: 0 }), balken(52));
    return VStack(root, kopf, Spacer({ minLength: 0 }), oben(34, 12), Spacer({ minLength: 0 }), liste(5, 22, 14));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const s = stand(ctx); return s ? Gauge({ value: s.zahl, max: 5, valueLabel: s.zahl + "/5", label: "Gebete", style: "circularCapacity" }) : Icon("mosque", { font: 28, label: "Sabrly Gebet" }); },
    rectangular: ctx => { const s = stand(ctx), L = { font: 15, lineLimit: 1 }; if (!s) return VStack({ align: "leading", spacing: 0, ...LEFT }, Text("Sabrly Gebet", { ...L, weight: "semibold" }), Text(ctx.state.st === "da" ? "Öffne Sabrly einmal" : "Nicht verbunden", L));
      const h = offeneHabits(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(s.held.name + (s.held.jetzt ? " bis " : " ab ") + hm(s.held.at), { ...L, weight: "semibold" }), HStack({ spacing: 4 }, Text(s.held.jetzt ? "noch" : "in", L), Text({ date: s.held.ms, style: "timer" }, { ...L, monospacedDigit: true })),
        Text(!h.alle ? s.zahl + " von 5 Gebeten" : h.offen ? h.offen + (h.offen === 1 ? " Habit offen" : " Habits offen") : "Alle Habits fertig", L)); },
    inline: ctx => { const s = stand(ctx); return Text(s ? s.held.name + (s.held.jetzt ? " bis " : " ab ") + hm(s.held.at) : "Sabrly Gebet"); },
  },
  control: ctx => { const s = stand(ctx); return { title: "Gebet abhaken", value: s ? s.zahl + " von 5" : "Sabrly", icon: "check", action: "tick" }; },
};
