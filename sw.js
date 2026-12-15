/* ============================================================
   KAIRÓS — sw.js (service worker)
   Etapa 4.6: que la app funcione sin conexión.

   Un service worker es un script que el navegador deja corriendo
   aparte de la página. Se pone en medio de cada petición de red
   y puede responder con una copia guardada en caché en vez de ir
   a internet. Eso es lo que cumple el requisito RNF02.

   Ojo: el service worker NO guarda tus datos. Tus sesiones y tus
   frases viven en IndexedDB (db.js). Aquí solo se guardan los
   archivos de la app: el HTML, el CSS, el JavaScript y los íconos.

   Para que el navegador note un cambio, hay que subir la VERSION.
   ============================================================ */

const VERSION = 'kairos-v10';

// Los archivos sin los cuales la app no puede arrancar.
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/catalogo.js',
  './js/db.js',
  './js/app.js',
  './js/graficas.js',
  './js/vendor/chart.umd.min.js',
  './fuentes/fraunces-variable.woff2',
  './fuentes/dm-sans-variable.woff2',
  './iconos/icono-192.png',
  './iconos/icono-512.png',
  './iconos/icono-maskable-512.png',
  './iconos/apple-touch-icon.png'
];

/* ---------- 1. Instalación: guardar los archivos ---------- */

self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(ARCHIVOS); })
      // Entra en servicio sin esperar a que se cierren las pestañas viejas.
      .then(function () { return self.skipWaiting(); })
  );
});

/* ---------- 2. Activación: borrar las cachés viejas ---------- */

self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys()
      .then(function (nombres) {
        return Promise.all(nombres.map(function (nombre) {
          if (nombre !== VERSION) return caches.delete(nombre);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* ---------- 3. Cada petición pasa por aquí ---------- */

self.addEventListener('fetch', function (evento) {
  const peticion = evento.request;

  // Solo nos metemos con las lecturas normales.
  if (peticion.method !== 'GET') return;

  const url = new URL(peticion.url);

  // a) Navegación: si no hay red, devolvemos el index guardado.
  //    Es una SPA, así que index.html sirve para cualquier ruta.
  if (peticion.mode === 'navigate') {
    evento.respondWith(
      fetch(peticion).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  // b) Nada viene de fuera: tipografías, Chart.js e íconos están en el
  //    propio proyecto, así que todo lo demás se resuelve desde la caché.
  evento.respondWith(
    caches.match(peticion).then(function (guardado) {
      if (guardado) return guardado;

      return fetch(peticion).then(function (respuesta) {
        // Guardamos una copia para la próxima vez.
        if (respuesta && respuesta.status === 200 && url.origin === location.origin) {
          const copia = respuesta.clone();
          caches.open(VERSION).then(function (cache) { cache.put(peticion, copia); });
        }
        return respuesta;
      });
    })
  );
});
