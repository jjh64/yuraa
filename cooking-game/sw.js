// 냠냠 식탁 세계 서비스 워커: 인터넷이 없어도 열리게 파일을 저장해 둔다.
// 온라인이면 늘 새 파일을 먼저 받으므로 게임을 고쳐도 이 파일은 그대로 두면 된다. 파일을 추가하면 아래 목록에 적는다.
const CACHE = 'yumyum-v2';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css', './icons/icon-192.png', './icons/icon-180.png',
  './vendor/three.min.js', './vendor/jua.woff2',
  ...['core', 'stage', 'models', 'food', 'chars', 'props', 'guests', 'more', 'data', 'menu', 'ui', 'steps', 'steps2', 'taste', 'kitchen', 'fusion', 'main'].map((f) => `./js/${f}.js`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // 같은 주소를 쓰는 다른 앱의 저장분은 건드리지 않는다
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('yumyum-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const saved = () => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }));
  const fresh = () => fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' })).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy))); }
    return res;
  });
  if (url.pathname.includes('/vendor/')) { e.respondWith(saved().then((hit) => hit || fresh())); return; } // 바뀌지 않는 큰 파일
  e.respondWith(fresh().catch(() => saved().then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
