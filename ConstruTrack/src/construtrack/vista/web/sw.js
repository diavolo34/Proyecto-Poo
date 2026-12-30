const CACHE_NOMBRE = 'construtrack-estatico-v3.1.0';
const RECURSOS_BASE = [
  './app.html',
  './index.html',
  './manifest.webmanifest',
  './css/estilos.css?v=3.1.0',
  './favicon.ico',
  './img/logo.svg',
  './img/apple-touch-icon.png',
  './img/icon-192.png',
  './img/icon-512.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE_NOMBRE)
      .then((cache) => cache.addAll(RECURSOS_BASE).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(
        claves.filter((k) => k.startsWith('construtrack-') && k !== CACHE_NOMBRE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const req = evento.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')
      || url.pathname.endsWith('/version.json')
      || url.pathname.endsWith('.apk')
      || url.pathname.endsWith('.exe')) {
    return;
  }

  const appFallback = new URL('./app.html', self.registration.scope).href;
  evento.respondWith(
    fetch(req)
      .then((respuesta) => {
        if (respuesta && respuesta.ok && respuesta.type === 'basic') {
          const copia = respuesta.clone();
          caches.open(CACHE_NOMBRE).then((cache) => cache.put(req, copia)).catch(() => {});
        }
        return respuesta;
      })
      .catch(() => caches.match(req).then((enCache) => enCache || caches.match(appFallback)))
  );
});
