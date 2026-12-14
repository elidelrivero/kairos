/* ============================================================
   KAIRÓS — db.js
   Etapa 4.3: la base de datos local.

   Todo se guarda con IndexedDB, la base de datos que el propio
   navegador trae dentro del dispositivo. Nada sale del celular:
   no hay servidor, no hay internet de por medio. Eso es lo que
   cumple el requisito RNF04 (privacidad).

   IndexedDB funciona con eventos, que son incómodos de encadenar.
   Aquí lo envolvemos en promesas para poder escribir, en app.js,
   cosas simples como:

       DB.listar('frases').then(function (frases) { ... });

   ============================================================ */

const DB = (function () {

  /* ---------- 1. Datos de la base ---------- */

  const NOMBRE = 'kairos';
  const VERSION = 1;

  // Los tres almacenes (el equivalente a las "tablas" de SQL).
  const ALMACENES = ['sesiones', 'frases', 'perfil'];

  // Frases con las que arranca la app la primera vez.
  const FRASES_INICIALES = [
    'Juego con calma, no con miedo.',
    'Un error no define el partido.',
    'Esfuérzate y sé valiente.',
    'Mi trabajo es el siguiente tiro.'
  ];

  let conexion = null; // se abre una sola vez y se reutiliza

  /* ---------- 2. Abrir la base ---------- */

  /**
   * Abre la base de datos. La primera vez (o cuando sube la VERSION)
   * se dispara onupgradeneeded, que es donde se crean los almacenes.
   */
  function abrir() {
    if (conexion) return conexion;

    conexion = new Promise(function (resolver, rechazar) {
      const solicitud = indexedDB.open(NOMBRE, VERSION);

      solicitud.onupgradeneeded = function (evento) {
        const db = evento.target.result;

        // Sesiones: id automático y un índice para ordenar por fecha.
        if (!db.objectStoreNames.contains('sesiones')) {
          const sesiones = db.createObjectStore('sesiones', {
            keyPath: 'id', autoIncrement: true
          });
          sesiones.createIndex('porFecha', 'fecha');
        }

        // Frases de enfoque: id automático.
        if (!db.objectStoreNames.contains('frases')) {
          db.createObjectStore('frases', { keyPath: 'id', autoIncrement: true });
        }

        // Perfil: un solo registro, con la clave fija 'actual'.
        if (!db.objectStoreNames.contains('perfil')) {
          db.createObjectStore('perfil', { keyPath: 'clave' });
        }
      };

      solicitud.onsuccess = function () { resolver(solicitud.result); };
      solicitud.onerror = function () { rechazar(solicitud.error); };
    });

    return conexion;
  }

  /* ---------- 3. El motor de las operaciones ---------- */

  /**
   * Ejecuta una operación dentro de una transacción y devuelve una promesa.
   * @param {string} almacen  'sesiones', 'frases' o 'perfil'
   * @param {string} modo     'readonly' para leer, 'readwrite' para escribir
   * @param {function} accion recibe el almacén y devuelve la solicitud
   */
  function operar(almacen, modo, accion) {
    if (ALMACENES.indexOf(almacen) === -1) {
      return Promise.reject(new Error('No existe el almacén: ' + almacen));
    }

    return abrir().then(function (db) {
      return new Promise(function (resolver, rechazar) {
        const transaccion = db.transaction(almacen, modo);
        const solicitud = accion(transaccion.objectStore(almacen));

        // Esperamos a que la transacción termine, no solo la solicitud:
        // así nos aseguramos de que el dato quedó realmente escrito.
        transaccion.oncomplete = function () { resolver(solicitud.result); };
        transaccion.onerror = function () { rechazar(transaccion.error); };
        transaccion.onabort = function () { rechazar(transaccion.error); };
      });
    });
  }

  /* ---------- 4. El CRUD ---------- */
  // Estas cuatro funciones son el requisito CRUD del proyecto.

  /** CREATE — guarda un objeto nuevo y devuelve su id. */
  function crear(almacen, objeto) {
    return operar(almacen, 'readwrite', function (a) { return a.add(objeto); });
  }

  /** READ — devuelve todos los registros del almacén. */
  function listar(almacen) {
    return operar(almacen, 'readonly', function (a) { return a.getAll(); });
  }

  /** READ — devuelve un solo registro por su id. */
  function obtener(almacen, id) {
    return operar(almacen, 'readonly', function (a) { return a.get(id); });
  }

  /** UPDATE — guarda un objeto que ya tiene id, reemplazando el anterior. */
  function actualizar(almacen, objeto) {
    return operar(almacen, 'readwrite', function (a) { return a.put(objeto); });
  }

  /** DELETE — borra un registro por su id. */
  function eliminar(almacen, id) {
    return operar(almacen, 'readwrite', function (a) { return a.delete(id); });
  }

  /* ---------- 5. Atajos propios de Kairós ---------- */

  /** El perfil es un único registro, así que tiene sus propios atajos. */
  function guardarPerfil(datos) {
    return actualizar('perfil', Object.assign({ clave: 'actual' }, datos));
  }

  function leerPerfil() {
    return obtener('perfil', 'actual');
  }

  /** Las sesiones se muestran de la más reciente a la más antigua. */
  function listarSesiones() {
    return listar('sesiones').then(function (sesiones) {
      return sesiones.sort(function (a, b) {
        return new Date(b.fecha) - new Date(a.fecha);
      });
    });
  }

  /** La primera vez que se abre la app, sembramos unas frases de ejemplo. */
  function sembrarFrases() {
    return listar('frases').then(function (frases) {
      if (frases.length > 0) return frases;

      const siembra = FRASES_INICIALES.map(function (texto) {
        return crear('frases', {
          texto: texto,
          creada: new Date().toISOString(),
          favorita: false
        });
      });

      return Promise.all(siembra).then(function () { return listar('frases'); });
    });
  }

  /* ---------- 6. Lo que queda disponible para app.js ---------- */
  return {
    crear: crear,
    listar: listar,
    obtener: obtener,
    actualizar: actualizar,
    eliminar: eliminar,
    guardarPerfil: guardarPerfil,
    leerPerfil: leerPerfil,
    listarSesiones: listarSesiones,
    sembrarFrases: sembrarFrases
  };

})();
