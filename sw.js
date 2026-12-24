// Offline-Unterstützung: App-Dateien aus dem Netz, bei fehlender Verbindung aus dem Cache.
const CACHE = 'sabrly-v7', LINK = 'sabrly-link';
// Scanner und Lebensmittelliste: groß, tragen ihre Version im Namen und ändern sich nie. Einmal geladen (nur mit eingeschalteter Ernährung), dann immer vom Handy,
// auch bei schlechtem Netz im Supermarkt. Neue Version = neuer Dateiname, hier und in dev/src/js eintragen.
const FEST = 'sabrly-fest', FESTE = ['scanner/zxing-3.1.9.js', 'scanner/zxing-3.1.9.wasm', 'essen/lebensmittel-3.json'].map(f => new URL(f, location.href).href);
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './apple-touch-icon.png',
  './fonts/barlow-condensed-latin-600-normal.woff2', './fonts/barlow-condensed-latin-700-normal.woff2',
  './fonts/instrument-serif-latin-400-normal.woff2'];
const LIBS = ['www.gstatic.com'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FEST && k !== LINK).map(k => caches.delete(k))))
  .then(() => caches.open(FEST)).then(c => c.keys().then(rs => Promise.all(rs.filter(x => !FESTE.includes(x.url)).map(x => c.delete(x))))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (FESTE.includes(url.origin + url.pathname)) {
    e.respondWith(caches.open(FEST).then(c => c.match(req).then(r => r || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  if (LIBS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
  }
});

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
  e.notification.close(); const url = new URL((e.notification.data || {}).url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    try { await (await caches.open(LINK)).put('link', new Response(JSON.stringify({ l: url.split('#')[1] || 'heute', t: Date.now() }))); } catch (x) {}
    const [c] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!c) return self.clients.openWindow(url);
    try { await c.focus(); } catch (x) {} c.postMessage({ sabrly: 'link' });
  })());
});
