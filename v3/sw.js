const CACHE = 'aziz-shop-v3-121';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './boot.js',
  './store.js',
  './core.js',
  './icons.js',
  './topup.js',
  './invbase.js',
  './invphones.js',
  './invglass.js',
  './invpochette.js',
  './invacc.js',
  './invreport.js',
  './invround.js',
  './barcode.js',
  './invcolor.js',
  './invset.js',
  './repair.js',
  './repairform.js',
  './repairguide.js',
  './report.js',
  './sync.js',
  './used.js',
  './extra.js',
  './home.js',
  './users.js',
  './backup.js',
  './adminset.js',
  './ctl.js',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = e.request.url, same = u.startsWith(self.location.origin), font = u.includes('fonts.googleapis.com') || u.includes('fonts.gstatic.com');
  if (!same && !font) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: same }).then(r => r || (same ? caches.match('./index.html') : new Response('', { status: 408 }))))
  );
});