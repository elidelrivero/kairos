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

   Dos estrategias, según el tipo de archivo:

   - El código (HTML, JS, CSS, manifest) se pide primero a la red y
     solo si no hay conexión se usa la copia guardada. Así cualquier
     cambio que se suba se ve en la siguiente carga, sin depender de
     que alguien se acuerde de cambiar la VERSION.

   - Lo pesado que casi nunca cambia (tipografías, íconos, Chart.js)
     sale directo de la caché, que es más rápido.

   La VERSION sigue sirviendo para limpiar cachés viejas cuando se
   agregan o quitan archivos de la lista.
   ============================================================ */

const VERSION = 'kairos-v18';

// Los archivos sin los cuales la app no puede arrancar.
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/catalogo.js',
  './js/db.js',
  './js/nube.js',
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

  // Lo de otros sitios no se toca (no hay, pero por si acaso).
  if (url.origin !== location.origin) return;

  // b) El código de la app: primero la red, la caché solo sin conexión.
  if (esCodigo(url)) {
    evento.respondWith(redPrimero(evento));
    return;
  }

  // c) Tipografías, íconos y Chart.js: primero la caché.
  evento.respondWith(cachePrimero(evento));
});


/* ---------- 4. Las dos estrategias ---------- */

/** ¿Es un archivo de código que puede cambiar con cada versión? */
function esCodigo(url) {
  if (url.pathname.indexOf('/vendor/') !== -1) return false;   // Chart.js no cambia
  return /\.(html|js|css|json)$/.test(url.pathname) || url.pathname.endsWith('/');
}

/** Guarda una copia en la caché. Si no hay espacio, la app sigue funcionando igual. */
function guardarCopia(peticion, copia) {
  return caches.open(VERSION)
    .then(function (cache) { return cache.put(peticion, copia); })
    .catch(function (error) { console.warn('No se pudo guardar en caché:', error); });
}

/** Red primero: trae lo más nuevo y actualiza la copia; sin red, usa la copia. */
function redPrimero(evento) {
  const peticion = evento.request;
  return fetch(peticion.url, { cache: 'no-cache' })
    .then(function (respuesta) {
      if (respuesta && respuesta.status === 200) {
        // waitUntil: el navegador no apaga el worker hasta terminar la copia.
        evento.waitUntil(guardarCopia(peticion, respuesta.clone()));
      }
      return respuesta;
    })
    .catch(function () {
      return caches.match(peticion);
    });
}

/** Caché primero: rápido para lo que casi nunca cambia. */
function cachePrimero(evento) {
  const peticion = evento.request;
  return caches.match(peticion).then(function (guardado) {
    if (guardado) return guardado;

    return fetch(peticion).then(function (respuesta) {
      if (respuesta && respuesta.status === 200) {
        // waitUntil: el navegador no apaga el worker hasta terminar la copia.
        evento.waitUntil(guardarCopia(peticion, respuesta.clone()));
      }
      return respuesta;
    });
  });
}
