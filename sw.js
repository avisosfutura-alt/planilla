/*******************************************************************************
 * Service worker — Planilla
 *
 * Guarda solo el "cascarón" (HTML, manifest, iconos). NUNCA cachea la API:
 * una planilla vieja mostrada como si fuera la actual es peor que no abrir.
 *
 * Al publicar un index.html nuevo, subir VERSION.
 ******************************************************************************/
var VERSION = 'planilla-v4';
var CASCARON = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
                './logo-futura.png', './logo-multitiendas.png', './logo-tresytres.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION)
    .then(function (c) { return c.addAll(CASCARON); })
    .then(function () { return self.skipWaiting(); })
    .catch(function () {}));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (llaves) {
    return Promise.all(llaves.map(function (k) { if (k !== VERSION) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var p = e.request;
  if (p.method !== 'GET') return;
  var url = new URL(p.url);
  if (url.origin !== self.location.origin) return;   // API y Google van directo a la red
  if (url.pathname.indexOf('/exec') !== -1) return;

  // Red primero. El código se pide sin caché: GitHub Pages deja guardar 10 min
  // y la página quedaba a medias entre dos versiones.
  var esCodigo = /\.(html|js|json)$/i.test(url.pathname) || url.pathname.endsWith('/') || p.mode === 'navigate';
  var aLaRed = esCodigo ? fetch(new Request(p.url, { cache: 'no-store' })) : fetch(p);

  e.respondWith(aLaRed.then(function (r) {
    var copia = r.clone();
    caches.open(VERSION).then(function (c) { c.put(p, copia); }).catch(function () {});
    return r;
  }).catch(function () {
    return caches.match(p).then(function (g) { return g || caches.match('./index.html'); });
  }));
});
