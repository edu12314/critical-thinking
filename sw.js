/* Offline shell for the Critical Thinking study site. */
const CACHE = 'ct-v27';
const CORE = ['./', 'index.html', 'assets/style.css', 'assets/app.js', 'assets/solve.js',
              'data/chapters.js', 'data/quiz.js', 'data/solutions.js', 'data/badwords.js', 'assets/filter.js', 'assets/sync.js', 'data/sheet.js',
              'data/video.js', 'data/figs.js', 'manifest.json', 'assets/app-shot.png',
              'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
              'icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('.mp4')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
