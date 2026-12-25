// HABITS UND AUFGABEN von heute, für alle Widgets gleich: was offen ist, abhaken, zurücknehmen
const wandTag = (ctx, plus = 0) => { const w = tagAb(ctx.now, ctx.state.a?.ds, ctx.timeZone), n = w.n + plus; return { n, d: isoOf(n), wt: (new Date(n * DAY).getUTCDay() + 6) % 7, m: w.m }; };
const habitsKurz = (a, von) => ({ h: a.h.filter(x => x.i !== a.p?.h).map(x => ({ i: x.i, n: x.n, e: x.e, w: x.w, g: x.g, l: x.l ? 1 : 0, d: x.d ?? null, s: x.s })), v: Object.fromEntries(Object.keys(a.d).filter(d => d >= von && a.d[d].h).map(d => [d, a.d[d].h])), t: a.t.filter(x => x.d).map(x => ({ i: x.i, n: x.n, p: x.p, d: x.d, u: x.u ?? "" })) });
const gilt = (x, d, wt) => x.s <= d && (!x.d || x.d.includes(wt));
// Wert eines Habits an einem Tag: Auszug, darüber die Haken aus dem Eingang. Bei Teilen die Menge der erledigten
const teile = (ctx, x, d) => { const r = ctx.state.a.v[d]?.[x.i], on = new Set(Array.isArray(r) ? r : []); for (let i = 0; i < x.g; i++) { const o = ctx.state.o["h_" + d + "_" + x.i + "#" + i]; if (o) o.v ? on.add(i) : on.delete(i); } return on; };
const wert = (ctx, x, d) => (x.l ? teile(ctx, x, d).size : Number((ctx.state.o["h_" + d + "_" + x.i] ?? { v: ctx.state.a.v[d]?.[x.i] }).v) || 0);
// Alles, was heute noch zu tun ist. Eben Abgehaktes bleibt 10 Minuten an seinem Platz stehen, damit nichts unter dem Finger wegrutscht
const dinge = ctx => {
  const a = ctx.state.a, D = wandTag(ctx), eben = k => ctx.now - (ctx.state.k?.[k] ?? 0) < 10 * MIN, L = [], zu = x => { if (!x.fertig || eben(x.k)) L.push(x); };
  const s = a.p && stand(ctx); if (s) for (const y of [...s.items].sort((p, q) => (s.m >= q.s && s.m < q.e) - (s.m >= p.s && s.m < p.e))) if (y.st !== "wait") zu({ k: "p_" + s.d + "_" + y.i, art: "gebet", n: y.name, x: y.st === "now" ? "bis " + hm(y.e) : y.st === "miss" ? "nachtragen" : "", m: s.m, fertig: y.st === "done" });
  const auf = p => a.t.filter(x => x.d <= D.d && (x.p === "h") === p).forEach(x => zu({ k: "t_" + x.i, art: "aufgabe", n: x.n, p: x.p, x: x.u, fertig: !!ctx.state.o["t_" + x.i]?.v }));
  auf(true);
  for (const x of a.h) {
    const v = wert(ctx, x, D.d), k = "h_" + D.d + "_" + x.i; if (x.w) { let c = 0; for (let i = 0; i <= D.wt; i++) if (wert(ctx, x, isoOf(D.n - i)) >= 1) c++; if (x.s > D.d || (v < 1 && x.w - c <= 6 - D.wt)) continue; } else if (!gilt(x, D.d, D.wt)) continue;   // Wochen-Habits erst, wenn das Ziel knapp wird
    zu({ k, art: "habit", id: x.i, n: x.n, e: x.e, l: x.l, v, x: x.g > 1 ? Math.min(v, x.g) + "/" + x.g : "", fertig: v >= x.g });
  }
  auf(false); return L.slice(0, 40);
};
const offen = ctx => dinge(ctx).filter(x => !x.fertig).length;
const letzter = ctx => { const z = ctx.state.z; return z && ctx.now - z.at < 10 * MIN ? z : null; };
// Vor dem Rechnen den neuesten Stand holen. Hängt das Netz, geht es nach 4 Sekunden mit dem letzten weiter, damit kein Tipp verloren geht
const frisch = ctx => Promise.race([holen(ctx, kurz), sleep(4000)]);
const abhaken = async (ctx, k) => {
  const s = ctx.state, such = () => (s.st === "da" && s.a ? dinge(ctx).find(y => y.k === k && !y.fertig) : null); let x = such(); if (!x) return;
  if (x.art === "habit" && (x.l || x.x)) { await frisch(ctx); x = such(); if (!x) return; }   // Zähler und Teile: Sabrly oder ein anderes Widget kann schon weiter sein
  let key = k, o = { v: 1 }, u = { v: 0 };
  if (x.art === "gebet") { o.m = x.m; u.m = x.m; } else if (x.l) { const on = teile(ctx, { i: x.id, g: +x.x.split("/")[1] }, k.slice(2, 12)); let i = 0; while (on.has(i)) i++; key += "#" + i; } else if (x.art === "habit") { o = { v: x.v + 1, b: x.v }; u = { v: x.v }; }
  s.z = { k: key, r: k, u, at: ctx.now }; s.k = { ...Object.fromEntries(Object.entries(s.k ?? {}).filter(([, at]) => ctx.now - at < 10 * MIN)), [k]: ctx.now }; await haken(ctx, key, o, x.art !== "habit" || x.v + 1 >= (+x.x.split("/")[1] || 1));
};
const nimmZurueck = async ctx => {
  const z = letzter(ctx), s = ctx.state; if (!z) return; const u = { ...z.u }; s.z = null; s.k = { ...s.k, [z.r]: 0 };
  if (z.k[0] === "h" && !z.k.includes("#")) { const d = z.k.slice(2, 12), i = z.k.slice(13); await frisch(ctx); if (s.st !== "da") return; u.v = Math.max(0, wert(ctx, { i }, d) - 1); u.b = Number(s.a.v[d]?.[i]) || 0; }   // Zähler: eins weniger als jetzt. Sabrly nimmt ihn nur zurück, wenn es den alten Stand (b) kennt
  await haken(ctx, z.k, u, false);
};
// Wechsel für den Zeitplan: Gebete, Tagesbeginn, Ende von „Rückgängig“
const wechsel = (ctx, dazu = [], max = 12) => {
  const a = ctx.state.a, z = ctx.state.z, h = wand(ctx.now, ctx.timeZone).n, L = [...dazu, ...(z ? [z.at + 10 * MIN + 1000] : [])]; if (!a) return [];
  for (let n = h - 1; n < h + 3; n++) { L.push(zeitpunkt(n, a.ds * 60, ctx.timeZone) + 1000); const T = a.p && tag(ctx, n, 0); if (T) for (const x of T.items) L.push(zeitpunkt(n, x.s, ctx.timeZone) + 1000, zeitpunkt(n, x.e, ctx.timeZone) + 1000); }
  return [...new Set(L)].filter(at => at > ctx.now + 1000).sort((x, y) => x - y).slice(0, max).map(at => ({ at, state: {} }));
};
// Eine Zeile zum Abhaken: links das Habit-Symbol oder ein Punkt, rechts der Kreis
const KREISHAKEN = [["M", 0.28, 0.52], ["L", 0.44, 0.67], ["L", 0.73, 0.36]];
const kasten2 = (x, d) => ZStack({ width: d, height: d }, x.fertig ? [Circle({ fill: x.art === "gebet" ? GOLD : INK, width: d, height: d }), Path({ d: KREISHAKEN, width: d, height: d, stroke: TIEF, lineWidth: 2.5, lineCap: "round", lineJoin: "round" })] : Circle({ stroke: x.art === "gebet" ? GOLD : "#FFFFFFB0", lineWidth: 2, width: d - 2, height: d - 2 }));
const zeichen = (x, s) => ZStack({ width: 20, height: 24 }, x.art === "habit" ? t(x.e, s, "regular", { fixedSize: true }) : x.art === "gebet" ? Icon("mosque", { font: 17, style: "fill", color: GOLD }) : Icon("flag", { font: 17, style: x.p === "h" ? "fill" : "bold", color: x.p === "h" ? "#FFB8A8" : GRAY }));
// Unter 38 Punkt Höhe kleinere Schrift, damit auch lange Namen in zwei Zeilen ganz dastehen
const dingZeile = (x, h, s = h < 38 ? 13 : 15) => Button({ action: "tick", args: { k: x.k }, label: x.n + (x.fertig ? ", erledigt" : " abhaken") }, HStack({ spacing: 6, height: h, ...LEFT }, zeichen(x, s), t(x.n, s, x.fertig ? "regular" : "medium", { ...LEFT, lineLimit: 2, lineGap: 0, color: x.fertig ? GRAY : INK }), x.x ? g(x.x, s, { monospacedDigit: true, fixedSize: true }) : null, kasten2(x, 22)));
// Wie viele Zeilen ein Text bei Schriftgröße f in w Punkten braucht, geschätzt mit je = Breite eines Zeichens. 99 = ein Wort passt nicht
const zeilen = (s, f, w, je) => { let z = 1, x = 0; for (const wort of String(s).split(/\s+/)) { const b = wort.length * f * je; if (b > w) return 99; if (x && x + f * 0.25 + b > w) { z++; x = b; } else x += (x ? f * 0.25 : 0) + b; } return z; };
