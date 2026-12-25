// GRUNDLAGEN, für alle Widgets gleich: Farben, Uhr, Schrift, Knöpfe, Ansicht vor dem Verbinden
const MIN = 60000, DAY = 86400000, FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const TAG = { light: "#0A6B3A", dark: "#074226" }, NACHT = { light: "#074A2B", dark: "#05301D" }, INK = "#FFFFFF", GRAY = "#FFFFFFD0", GOLD = "#F0CE86", TIEF = "#06361F", SPUR = "#FFFFFF47";
const ALT = "Öffne Sabrly einmal";   // der Auszug reicht nicht mehr bis heute
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const wand = (ms, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(ms))) p[type] = +value; return { n: dayAt(p.year, p.month, p.day), m: p.hour * 60 + p.minute, utc: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) }; };
const isoOf = n => new Date(n * DAY).toISOString().slice(0, 10), tagName = n => formatOf("de-DE", { weekday: "short", timeZone: "UTC" }).format(new Date(n * DAY)).replace(".", "");
const zeitpunkt = (n, m, zone) => { const t = n * DAY + m * MIN, r = t - (wand(t, zone).utc - t); return t - (wand(r, zone).utc - r); };   // Minute m des Tages n auf der Wanduhr, auch in der Nacht der Zeitumstellung
const tagAb = (ms, ds, zone) => { const w = wand(ms, zone), f = w.m < (ds || 0) * 60; return { n: w.n - (f ? 1 : 0), m: w.m + (f ? 1440 : 0) }; };   // Sabrly-Tag: vor dem Tagesbeginn gilt noch gestern
const hm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");

const t = (s, font = 15, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const g = (s, font = 15, o = {}) => t(s, font, "regular", { color: GRAY, ...o });
const knopf = (label, action, o = {}, args) => Button({ action, args }, t(label, 15, "semibold", { color: TIEF, minScale: 0.8, background: INK, clip: "capsule", height: 36, padding: { horizontal: 12 }, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 }, ...o }));
const leise = (label, action, args) => Button({ action, args }, t(label, 13, "semibold", { minScale: 0.8, clip: "capsule", height: 36, padding: { horizontal: 12 }, maxWidth: "infinity", border: { color: "#FFFFFF66", width: 1 }, margin: { horizontal: -4, bottom: -4 } }));
const rund = (icon, label, action, o = {}) => Button({ action }, Icon(icon, { label, font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing", ...o }));
const KREIS = { color: INK, frameAlign: "center", clip: "circle", border: { color: "#FFFFFF66", width: 1 } };

// Vor dem Verbinden: einladen, dann den Code zeigen
// name, satz, kurz: was das Widget ist. bild(w, f): seine Form ohne Werte, höchstens 34 hoch in klein, 24 in mittel, 70 in groß, 150 darüber
const anfang = (ctx, root, W, { name, satz, kurz, bild, tief = TIEF, grau = GRAY, punkt = "#FFFFFF26" }) => {
  const grau_ = (s, font = 15, o = {}) => g(s, font, { color: grau, ...o }), f = ctx.family, s = ctx.state, klein = f === "small", gross = f !== "small" && f !== "medium", w = Math.min(W, 335), code = s.st === "code", teil = s.code.slice(0, 4) + " " + s.code.slice(4), note = klein ? (s.note || "").split(",")[0] : s.note;   // „Kein Netz, bitte nochmal“ passt in klein nicht ganz hinein
  const schritt = (n, a) => HStack({ spacing: 12, height: 32, ...LEFT }, ZStack({ width: 28, height: 28 }, Circle({ fill: punkt, width: 28, height: 28 }), t(n, 13, "semibold")), t(a, 15));
  const schritte = VStack({ align: "leading", spacing: 8, width: w }, schritt(1, "Hier auf „Verbinden“ tippen"), schritt(2, "Code in Sabrly eingeben"), schritt(3, "Hier bestätigen"));
  const kopf = code ? VStack({ align: "leading", spacing: 2 }, grau_(note || (klein ? "Sabrly-Code" : "Code für Sabrly"), klein ? 13 : 15), klein ? HStack({ spacing: 0, ...LEFT }, VStack({ align: "leading", spacing: 0 }, t(s.code.slice(0, 4), 28, "bold", { design: "monospaced" }), t(s.code.slice(4), 28, "bold", { design: "monospaced" })), Spacer({ minLength: 0 }), rund("arrow-clockwise", "Neuer Code", "neuerCode")) : HStack(LEFT, t(teil, gross ? 34 : 28, "bold", { design: "monospaced" }), Spacer({ minLength: 0 }), rund("arrow-clockwise", "Neuer Code", "neuerCode")), klein ? null : grau_("In Sabrly: Einstellungen, dann Widgets", 13, { margin: { top: 4 } }))
    : VStack({ align: "leading", spacing: klein ? 4 : 2 }, t(name, klein ? 17 : 28, "bold"), grau_(note || (klein ? kurz : satz), 15, { minScale: 0.8 }));
  const unten = code ? knopf(klein ? "Eingegeben" : "Code eingegeben", "fertig", { color: tief }) : knopf("Verbinden", "verbinden", { color: tief }), form = bild(w, f);
  if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, form, Spacer({ minLength: 0 }), kopf, Spacer({ minLength: 0 }), unten), VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, Spacer({ minLength: 0 }), schritte, Spacer({ minLength: 0 })));
  if (gross) return VStack(root, form, Spacer({ minLength: 0 }), kopf, Spacer({ minLength: 0 }), f === "large" && code ? null : schritte, Spacer({ minLength: 0 }), unten);
  return VStack(root, code ? null : form, code ? null : Spacer({ minLength: 0 }), kopf, Spacer({ minLength: klein ? 0 : 8 }), unten);
};
