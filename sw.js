// المالية ببساطة — عامل الخدمة: بيخلي المنصة تفتح كتطبيق وبتسرّع الصفحات
// لا يخزّن أي بيانات من سوبابيس (الحسابات والدروس بتنجاب من النت دايماً)
const VERSION = '202612240123';
const CACHE = 'mb-' + VERSION;
const CORE = ['./', 'index.html', 'app.html', 'login.html', 'lesson.html', 'pricing.html', 'live.html', 'account.html', 'offline.html',
  'assets/css/app.css', 'assets/js/sb.js', 'assets/js/ui.js', 'assets/js/config.js', 'assets/js/student.js', 'assets/js/pwa.js',
  'assets/img/sahm-photo.webp', 'assets/img/icon-192.png', 'assets/img/favicon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mb-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // سوبابيس والخطوط والمكتبات: من النت مباشرة
  if (req.mode === 'navigate') {                          // الصفحات: من النت أول، وإذا ما في نت من الذاكرة
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('offline.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {          // الملفات: من الذاكرة وبتتحدث بالخلفية
    const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
