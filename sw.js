// Service worker: makes the app installable and usable offline.
// Online it always takes the newest version; offline it uses the saved copy.
const CACHE = 'opp-tracker-v20';
const SHELL = [
  './', './index.html', './styles.css?v=20', './data.js?v=20', './reader.js?v=20', './daily.js?v=20', './app.js?v=20', './config.js', './sync.js?v=20',
  './vendor/supabase.js', './manifest.webmanifest',
  './fonts/overpass-latin-wght-normal.woff2', './fonts/overpass-latin-ext-wght-normal.woff2',
  './img/aircraft.svg', './img/apron.svg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  // Only this app's own files. Sync and the link reader must never be answered from the cache.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || Response.error()))
  );
});
