// Top 100 service worker: precached app shell + data, offline-first.
// Bump VERSION whenever you change any file so clients pick up the update.
const VERSION = 'v1.11.0';
const CACHE = `top100-${VERSION}`;
const RUNTIME = `top100-runtime-${VERSION}`;

const CATS = ['movies', 'series', 'music', 'books', 'places', 'restaurants', 'cafes', 'drinks', 'mobiles', 'apps'];
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/styles.css',
  'css/stages.css',
  'css/theme.css',
  'css/remote-discs.css',
  'css/stages2.css',
  'css/stages3.css',
  'css/pages.css',
  'css/rtl.css',
  'js/app.js',
  'js/stages.js',
  'js/motion.js',
  'js/i18n.js',
  'js/icons.js',
  'js/categories.js',
  'assets/fonts/nexa-bold.woff2',
  'assets/icons/logo.png',
  'assets/icons/mascot-body.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/favicon-32.png',
  'assets/icons/apple-touch-icon.png',
  ...CATS.map(c => `data/${c}.json`),
  ...CATS.map(c => `assets/art/${c}.webp`),
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('top100-') && k !== CACHE && k !== RUNTIME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Google Fonts (Archivo, JetBrains Mono): cache first so the look survives offline.
  // Item thumbnails from Wikimedia and fonts from Google: cache first so they survive offline.
  if (url.hostname === 'upload.wikimedia.org' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith((async () => {
      const cache = await caches.open(RUNTIME);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      } catch {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  // Let the browser stream video with range requests; don't cache it.
  if (req.headers.has('range') || url.pathname.endsWith('.mp4')) return;

  // Navigations: network first so new deploys show up, fall back to cached shell.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        const c = await caches.open(CACHE);
        c.put('index.html', res.clone());
        return res;
      } catch {
        return (await caches.match('index.html')) || (await caches.match('./'));
      }
    })());
    return;
  }

  // Images & fonts rarely change: cache first.
  if (/\.(webp|png|jpe?g|svg|woff2)$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cached = (await (await caches.open(CACHE)).match(req, { ignoreSearch: true }))
        || (await (await caches.open(RUNTIME)).match(req, { ignoreSearch: true }));
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(RUNTIME)).put(req, res.clone());
        return res;
      } catch {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
    return;
  }

  // Code & data: stale-while-revalidate — instant from cache, refreshed in the background.
  event.respondWith((async () => {
    const cached = await (await caches.open(CACHE)).match(req, { ignoreSearch: true });
    const network = fetch(req).then(async res => {
      if (res.ok && res.type === 'basic') (await caches.open(CACHE)).put(req, res.clone());
      return res;
    }).catch(() => cached || new Response('', { status: 504, statusText: 'Offline' }));
    if (cached) { event.waitUntil(network); return cached; }
    return network;
  })());
});
