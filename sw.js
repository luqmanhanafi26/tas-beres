/* sw.js — cache aset statis (cache-first + revalidasi latar). Panggilan API ke script.google.com TIDAK pernah di-cache. */
var VERSI = 'tasberes-1.3.0';
var ASET = ['./', 'index.html', 'pengasuh.html', 'manifest.json', 'css/app.css?v=1.3.0', 'js/config.js?v=1.3.0', 'js/ikon.js?v=1.3.0', 'js/inti.js?v=1.3.0',
  'js/halaman.js?v=1.3.0', 'js/admin.js?v=1.3.0', 'js/pengasuh.js?v=1.3.0', 'js/lib/qrcode.min.js?v=1.3.0', 'fonts/plus-jakarta-sans.woff2', 'img/tas-3d.webp', 'img/mahkota-3d.webp', 'img/ikon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\/demo\//.test(u.pathname)) return;   // API & demo: langsung jaringan
  e.respondWith(caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(e.request, c); }); } return r; }).catch(function () { return hit; });
    return hit || net;
  }));
});
