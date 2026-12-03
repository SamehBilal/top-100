// Top 100 service worker: offline cache for the static site.
// Bump VERSION whenever you change any file so returning visitors get the update.
const VERSION = 'v2.0.1';
const CACHE = `top100-${VERSION}`;

const PRECACHE = [
  './',
  'index.html',
  'categories.html',
  'about.html',
  'how-it-works.html',
  'my-lists.html',
  'admin-panel.html',
  'login.html',
  'register.html',
  'categories/apps.html',
  'categories/books.html',
  'categories/cafes.html',
  'categories/drinks.html',
  'categories/mobiles.html',
  'categories/movies.html',
  'categories/music.html',
  'categories/places.html',
  'categories/restaurants.html',
  'categories/series.html',
  'manifest.webmanifest',
  'js/top100.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'data/apps.json',
  'data/books.json',
  'data/cafes.json',
  'data/drinks.json',
  'data/mobiles.json',
  'data/movies.json',
  'data/music.json',
  'data/places.json',
  'data/restaurants.json',
  'data/series.json',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/favicon-32.png',
  'css/admin-panel.css',
  'css/app.css',
  'css/application.css',
  'css/bootstrap.min.css',
  'css/common1.css',
  'css/component(1).css',
  'css/component(2).css',
  'css/component(3).css',
  'css/component.css',
  'css/custommovies.css',
  'css/default(1).css',
  'css/default(2).css',
  'css/default(3).css',
  'css/default.css',
  'css/demoabout.css',
  'css/demobooks.css',
  'css/democafes.css',
  'css/demodrinks.css',
  'css/demoplaces.css',
  'css/menu.css',
  'css/menu_topside(1).css',
  'css/menu_topside(2).css',
  'css/menu_topside.css',
  'css/normalize.css',
  'css/style.css',
  'css/style1.css',
  'css/toolkit.css',
  'css/tooltip-flip.css',
  'css/tooltip-round.css',
  'favicon.ico',
  'fonts/font-awesome-4.2.0/css/font-awesome.min.css',
  'img/1.png',
  'img/10.png',
  'img/2.png',
  'img/3.png',
  'img/4.png',
  'img/5.png',
  'img/6.png',
  'img/7.png',
  'img/8.png',
  'img/9.png',
  'img/Cinema (2).png',
  'img/Stand.png',
  'img/album1.jpg',
  'img/album10.jpg',
  'img/album11.jpg',
  'img/album2.jpg',
  'img/album3.jpg',
  'img/album4.jpg',
  'img/album5.jpg',
  'img/album6.jpg',
  'img/album7.jpg',
  'img/album8.jpg',
  'img/album9.jpg',
  'img/bag.png',
  'img/books3.png',
  'img/new user.png',
  'img/plate 1.png',
  'img/screen.png',
  'img/starbucks-logo-trans.png',
  'img/talaga1.png',
  'img/talaga2.png',
  'img/top100.png',
  'img/user3.jpg',
  'js/abbey-load.js',
  'js/app.js',
  'js/application.js',
  'js/bootstrap.min.js',
  'js/chart.js',
  'js/classie.js',
  'js/classiee.js',
  'js/classieee.js',
  'js/clipboard.min.js',
  'js/demo2.js',
  'js/example.js',
  'js/imagesloaded.pkgd.min.js',
  'js/jquery-3.1.1.min.js',
  'js/jquery.min.js',
  'js/main(2).js',
  'js/main.js',
  'js/masonry.pkgd.min.js',
  'js/modernizr.custom(2).js',
  'js/modernizr.custom.79639.js',
  'js/modernizr.custom.js',
  'js/resize-slider-min.js',
  'js/toolkit.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('top100-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Let the browser stream video with range requests; don't cache it.
  if (req.headers.has('range') || url.pathname.endsWith('.mp4')) return;

  // Images, fonts and audio rarely change: cache first.
  if (/\.(png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot|mp3)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
    return;
  }

  // Pages, code and data: serve from cache, refresh in the background.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req).then(res => {
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    }).catch(async () => hit || (req.mode === 'navigate' ? cache.match('index.html') : new Response('', { status: 504, statusText: 'Offline' })));
    if (hit) { event.waitUntil(network); return hit; }
    return network;
  })());
});
