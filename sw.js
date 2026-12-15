/* nblocks 오프라인 캐시: 화면은 네트워크 우선(최신 반영), 나머지는 캐시 우선 후 갱신 */
const VERSION = 'nblocks-v14';
const FILES = [
  './', 'index.html', 'numbers.html', 'letters.html', 'play.html', 'stickers.html', 'worksheet.html', 'parents.html', 'policy.html', 'subway.html', 'elevator.html',
  'config.js', 'assets/core.js', 'assets/drive.js', 'assets/drive3d.js', 'assets/glyphs.js', 'assets/subway.json', 'assets/core.css', 'manifest.webmanifest',
  'assets/fonts/pretendard-subset.woff2', 'assets/fonts/jua-subset.woff2', 'assets/fonts/andika-700.woff2',
  'assets/fonts/fredoka-500.woff2', 'assets/fonts/fredoka-600.woff2', 'assets/fonts/fredoka-700.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
