// VERBINDUNG ZU SABRLY, für alle Widgets gleich (Gegenstück: dev/src/js/widgets.js in der App).
// Das Widget kennt kein Passwort. Beim Verbinden zeigt es einen Code, Sabrly legt dafür einen Schlüssel zu einem Hilfskonto bereit. Dort liest es den Auszug und wirft Haken ein.
const WEB_KEY = "@WEBKEY@", DOCS = "projects/@PROJEKT@/databases/(default)/documents", FIRE = "https://firestore.googleapis.com/v1/" + DOCS, KONTO = "https://identitytoolkit.googleapis.com/v1/accounts:";
const WEG = /INVALID_REFRESH_TOKEN|TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|EMAIL_NOT_FOUND|INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD/, LEER = { st: "neu", code: "", note: "", a: null, o: {}, z: null };
const zugang = () => storage.get("zugang", null);
const post = async (what, url, body, card) => {
  const form = typeof body === "string", r = await fetch(url, { method: "POST", headers: { "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json", ...(card ? { Authorization: "Bearer " + card } : {}) }, body: form ? body : JSON.stringify(body) });
  const text = await r.text(); let j = {}; try { j = JSON.parse(text) ?? {}; } catch { }
  if (r.ok) return j;
  throw new Error("HTTP " + r.status + " for " + what + ": " + String((Array.isArray(j) ? j[0] : j)?.error?.message ?? "").slice(0, 120));
};
const doc = (uid, id) => DOCS + "/users/" + uid + "/data/" + id;
// Eine leere oder halbe Antwort heißt nicht „nichts da“: Sonst verschwänden Haken aus der Anzeige
const lesen = async (card, uid, ids) => { const L = await post("Auszug", FIRE + ":batchGet", { documents: ids.map(id => doc(uid, id)) }, card); if (!Array.isArray(L) || L.filter(x => x?.found || x?.missing).length < ids.length) throw new Error("Auszug unvollständig"); return ids.map(id => L.find(x => x?.found?.name?.endsWith("/data/" + id))?.found.fields ?? null); };
// Tageskarte aus dem Schlüssel, gilt eine Stunde
const karte = async () => {
  const z = zugang(), alt = storage.get("karte", null); if (!z) return null; if (alt && alt.bis > Date.now()) return alt.id;
  const j = await post("Anmeldung", "https://securetoken.googleapis.com/v1/token?key=" + WEB_KEY, "grant_type=refresh_token&refresh_token=" + encodeURIComponent(z.r)); if (!j.id_token) return null;
  if (j.refresh_token && j.refresh_token !== z.r) storage.set("zugang", { ...z, r: j.refresh_token });
  storage.set("karte", { id: j.id_token, bis: Date.now() + (Number(j.expires_in) - 120) * 1000 }); return j.id_token;
};
// Schickt Sabrly Mitteilungen selbst (Auszug „m“), verstummen die Erinnerungen zu diesem Haken sofort und nicht erst, wenn Sabrly wieder offen war. f: 1 = erledigt, 0 = doch wieder offen
const ruhe = async L => {
  const m = storage.get("ruhe", null); if (!m) return;
  for (const f of [1, 0]) { const i = L.filter(([, x]) => x.f === f).map(([k]) => m.g[k.split("#")[0]]).filter(Boolean); if (i.length) try { await post("Ruhe", m.u + "/still", { k: m.k, i, ...(f ? {} : { an: 1 }) }); } catch { } }
};
// Haken warten in „post“, bis sie angekommen sind. Angekommene (ok = wann) bleiben noch 5 Minuten, falls load() gerade einen älteren Stand liest.
const werfen = async card => {
  const all = storage.get("post", {}), neu = Object.entries(all).filter(([, x]) => !x.ok).slice(-60);
  if (neu.length) await post("Haken", FIRE + ":commit", { writes: [{ update: { name: doc(zugang().u, "ein"), fields: { o: { mapValue: { fields: Object.fromEntries(neu.map(([k, x]) => [k, { stringValue: JSON.stringify(x.o) }])) } } } }, updateMask: { fieldPaths: neu.map(([k]) => "o.`" + k.replace(/[\\`]/g, "\\$&") + "`") } }] }, card);
  const now = storage.get("post", {}); for (const [k, x] of neu) if (now[k]?.at === x.at) now[k].ok = Date.now();
  storage.set("post", Object.fromEntries(Object.entries(now).filter(([, x]) => !x.ok || x.at > Date.now() - 300000)));
  await ruhe(neu);
};
const getrennt = (s, note) => { for (const k of ["zugang", "karte", "post", "kasten", "ruhe"]) storage.remove(k); Object.assign(s, LEER, { note }); };
// load(): erst Wartendes senden, dann Eingang und Auszug lesen. Ohne Netz bleibt der letzte Stand stehen. Es bleibt nur, was dieses Widget zeigt: kurz(a) vom Auszug, noetig = [Arten, Tage zurück] vom Eingang.
// Der wächst, solange Sabrly zu bleibt, und der Zustand fasst höchstens 64 KB
const holen = async (ctx, kurz) => {
  const s = ctx.state; if (!zugang()) { if (s.st === "da") getrennt(s, ""); return; }
  s.st = "da";
  const runde = async () => { const card = await karte(); if (!card) return null; await werfen(card); const los = Date.now(); return [...await lesen(card, zugang().u, ["ein", "auszug"]), los]; };
  try {
    let L; try { L = await runde(); if (L && !L[1]) throw new Error("HTTP 403 for Auszug: leer"); } catch (e) { if (!/^HTTP 40[13]/.test(e.message)) throw e; storage.remove("karte"); L = await runde(); }   // Karte ungültig oder Auszug weg: frisch anmelden. So fällt auf, wenn Sabrly getrennt hat
    if (!L) return; const [ein, aus, los] = L;
    if (aus) { const a = JSON.parse(aus.j.stringValue); s.a = kurz(a); a.m ? storage.set("ruhe", a.m) : storage.remove("ruhe"); }
    const o = {}; for (const [k, v] of Object.entries(ein?.o?.mapValue?.fields ?? {})) try { o[k] = JSON.parse(v.stringValue); } catch { }
    for (const [k, x] of Object.entries(storage.get("post", {}))) if (!(x.ok < los)) o[k] = x.o;   // noch unterwegs. Vor dem Lesen Angekommenes steckt schon im Gelesenen, dort ist es vielleicht schon weitergezählt
    const ab = isoOf(wand(ctx.now, ctx.timeZone).n - noetig[1]); s.o = Object.fromEntries(Object.entries(o).filter(([k]) => noetig[0].includes(k[0]) && (k[0] === "t" || k.slice(2, 12) >= ab)));
  } catch (e) { if (WEG.test(e.message)) getrennt(s, "Verbindung getrennt"); else if (!s.a) throw e; }
};
// Ein Haken: sofort zeigen, dann senden. Klappt das nicht, geht er beim nächsten Laden mit. fertig: Ist damit alles getan (bei Zählern und Teilen erst am Ziel)?
const haken = async (ctx, key, o, fertig = !!o.v) => {
  ctx.state.o = { ...ctx.state.o, [key]: o }; storage.set("post", { ...storage.get("post", {}), [key]: { o, at: Date.now(), f: fertig ? 1 : 0 } });
  try { const card = await karte(); if (card) await werfen(card); } catch (e) { if (WEG.test(e.message)) getrennt(ctx.state, "Verbindung getrennt"); }
};
const kasten = code => ({ email: "k-" + code.toLowerCase() + "@widget.sabrly.invalid", password: "Sabrly-" + code, returnSecureToken: true });
const verbinden = {
  async verbinden(ctx) {
    const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", code = Array.from({ length: 8 }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
    const alt = storage.get("kasten", null); if (alt) try { await post("Code", KONTO + "delete?key=" + WEB_KEY, { idToken: alt }); } catch { }   // „Neuer Code“: den alten Briefkasten nicht liegen lassen
    try { const k = await post("Code", KONTO + "signUp?key=" + WEB_KEY, kasten(code)); storage.set("kasten", k.idToken ?? null); Object.assign(ctx.state, LEER, { st: "code", code }); } catch { ctx.state.note = "Kein Netz, bitte nochmal"; }
  },
  async neuerCode(ctx) { await verbinden.verbinden(ctx); },
  async fertig(ctx) {
    const s = ctx.state;
    try {
      const k = await post("Code", KONTO + "signInWithPassword?key=" + WEB_KEY, kasten(s.code)), [brief] = await lesen(k.idToken, k.localId, ["brief"]);
      if (!brief) { s.note = "Noch nichts da"; return; }
      getrennt(s, ""); storage.set("zugang", { r: brief.r.stringValue, u: brief.u.stringValue }); s.st = "da";
      try { await post("Code", FIRE + ":commit", { writes: [{ delete: doc(k.localId, "brief") }] }, k.idToken); await post("Code", KONTO + "delete?key=" + WEB_KEY, { idToken: k.idToken }); } catch { }
      await widget.load(ctx);
    } catch (e) { if (s.st === "da") return; if (WEG.test(e.message)) Object.assign(s, LEER, { note: "Code abgelaufen" }); else s.note = "Kein Netz, bitte nochmal"; }
  },
};
