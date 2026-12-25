// Offline-Unterstützung: Sabrly startet auch ohne Netz und wartet bei schwachem Netz nicht darauf.
const CACHE = 'sabrly-v8', FEST = 'sabrly-fest', LINK = 'sabrly-link', WURZEL = new URL('./', location.href).href, GRENZE = 2500; // so viele ms darf die Seite aus dem Netz brauchen
// Tragen ihre Version im Namen und ändern sich nie: einmal geladen, dann immer vom Handy. Scanner und Lebensmittelliste (nur mit eingeschalteter Ernährung), dazu Firebase.
// Neue Version = neuer Dateiname, hier und in dev/src eintragen (Firebase: shell.html).
const LIBS = ['app', 'auth', 'firestore'].map(x => `https://www.gstatic.com/firebasejs/10.12.2/firebase-${x}-compat.js`);
const FESTE = ['scanner/zxing-3.1.9.js', 'scanner/zxing-3.1.9.wasm', 'essen/lebensmittel-3.json'].map(f => WURZEL + f).concat(LIBS);
// Kommen immer zuerst vom Handy. Inhalt geändert = CACHE hochzählen; nur config.js wird bei jedem Öffnen im Hintergrund erneuert. './' ist die Seite selbst (index.html).
const SHELL = ['./', './config.js', './manifest.webmanifest', './icon-192.png', './apple-touch-icon.png',
  './fonts/barlow-condensed-latin-600-normal.woff2', './fonts/barlow-condensed-latin-700-normal.woff2',
  './fonts/instrument-serif-latin-400-normal.woff2'];
const VOM_HANDY = SHELL.slice(1).map(f => new URL(f, WURZEL).href);
const nachgefragt = r => { try { return new Request(r, { cache: 'no-cache' }); } catch (e) { return r; } }; // beim Server nachfragen, statt bis zu zehn Minuten die Kopie des Browsers zu nehmen
const gut = r => r.ok && r.status === 200 && r.type === 'basic'; // keine Fehlerseite, keine Umleitung

// Laden Seite und config.js nicht, bleibt die bisherige Fassung samt ihrer Kopie, und der Browser versucht es beim nächsten Öffnen wieder. Schriften und Symbole holt sonst erstHandy() nach.
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(SHELL.slice(0, 2).map(nachgefragt)); await Promise.allSettled(SHELL.slice(2).map(f => c.add(nachgefragt(f)))); })); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(FEST), voll = [];
  for (const u of LIBS) if (!await c.match(u)) { const r = await caches.match(u); if (r) await c.put(u, r.clone()).catch(() => voll.push([u, r])); } // lagen früher im Speicher der Version
  for (const x of await c.keys()) if (!FESTE.includes(x.url)) await c.delete(x);
  for (const k of await caches.keys()) if (k.startsWith('sabrly-') && ![CACHE, FEST, LINK].includes(k)) await caches.delete(k); // auf derselben Adresse können andere Apps liegen
  for (const [u, r] of voll) await c.put(u, r).catch(() => {}); // war der Speicher voll, ist jetzt Platz
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = req.url.split(/[?#]/)[0], antwort = p => e.respondWith(p.catch(() => fetch(req))); // versagt der Zwischenspeicher, hilft das Netz
  if (FESTE.includes(u)) antwort(fest(e, u));
  else if (u === WURZEL || u === WURZEL + 'index.html') antwort(erstNetz(e, WURZEL));
  else if (u.startsWith(WURZEL + 'gebetszeiten/')) antwort(erstNetz(e, u));
  else if (VOM_HANDY.includes(u)) antwort(erstHandy(e, u));
});
// Neues kommt sofort an. Dauert es zu lange, gilt die Kopie vom Handy; was dann noch eintrifft, liegt beim nächsten Öffnen bereit.
async function erstNetz(e, u) {
  const c = await caches.open(CACHE), da = await c.match(u);
  const netz = (async () => {
    const r = await fetch(nachgefragt(e.request)); if (!gut(r)) { if (da) return da; return r; }
    if (da && r.headers.get('etag') && r.headers.get('etag') === da.headers.get('etag')) { if (r.body) r.body.cancel().catch(() => {}); return da; } // unverändert: nichts laden
    if (da) await r.clone().arrayBuffer(); // erst ganz laden: Reißt die Verbindung mittendrin ab, gilt die Kopie
    const merken = c.put(u, r.clone()).catch(() => {}); if (da) await merken; else e.waitUntil(merken); return r;
  })();
  if (!da) return netz;
  e.waitUntil(netz.catch(() => {}));
  return Promise.race([netz.catch(() => da), new Promise(ok => setTimeout(ok, GRENZE, da))]);
}
async function erstHandy(e, u) {
  const c = await caches.open(CACHE), da = await c.match(u);
  const laden = async () => { const r = await fetch(nachgefragt(e.request)); if (gut(r)) await c.put(u, r.clone()).catch(() => {}); return r; };
  if (!da) return laden();
  if (u.endsWith('config.js')) e.waitUntil(laden().catch(() => {}));
  return da;
}
// Skripte von fremden Servern lädt der Browser sonst so, dass sich ein Fehler nicht erkennen lässt ('opaque'). Solche Kopien gelten nur, bis es eine geprüfte gibt.
async function fest(e, u) {
  const c = await caches.open(FEST), da = await c.match(u); if (da && da.type !== 'opaque') return da;
  try { const r = await fetch(u, { mode: 'cors', credentials: 'omit' }); if (r.ok) { e.waitUntil(c.put(u, r.clone()).catch(() => {})); return r; } } catch (x) {}
  return da || fetch(e.request);
}

/* ---------- Mitteilungen (siehe dev/src/js/mitteilungen.js) ----------
   Der Text kommt verschlüsselt an, lesen kann ihn nur dieses Gerät. Ältere Erinnerungen zur selben Sache verschwinden, damit sie sich nicht stapeln. */
self.addEventListener('push', e => {
  let j = null; try { j = e.data && e.data.json(); } catch (x) {}
  const n = (j && j.notification) || e.notification; if (!n || !n.title) return; // dann zeigt iOS die Mitteilung selbst an
  const d = n.data || {};
  e.waitUntil((async () => {
    try { for (const a of await self.registration.getNotifications()) if (d.g && a.data && a.data.g === d.g) a.close(); } catch (x) {}
    await self.registration.showNotification(n.title, { body: n.body || '', lang: 'de', icon: './icon-192.png', data: { ...d, url: n.navigate || './' } });
  })());
});
// Tipp: Sabrly öffnen. Das Ziel liegt zusätzlich im Speicher, weil iOS es beim Öffnen manchmal verliert (WebKit 263687).
self.addEventListener('notificationclick', e => {
  e.notification.close(); let url = self.registration.scope; try { const z = new URL((e.notification.data || {}).url || './', url).href; if (z.startsWith(url)) url = z; } catch (x) {}
  e.waitUntil((async () => {
    try { await (await caches.open(LINK)).put('link', new Response(JSON.stringify({ l: url.split('#')[1] || 'heute', t: Date.now() }))); } catch (x) {}
    const [c] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!c) return self.clients.openWindow(url);
    try { await c.focus(); } catch (x) {} c.postMessage({ sabrly: 'link' });
  })());
});
