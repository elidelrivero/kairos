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

  /*
     Frases con las que arranca la app la primera vez. Van sin deporte,
     o sea que le salen a cualquiera, así que tienen que servirle igual
     a un basquetbolista y a un nadador: nada de "partido" ni de "tiro".
     Las frases propias de cada disciplina viven en catalogo.js.
  */
  const FRASES_INICIALES = [
    'Compito con calma, no con miedo.',
    'Un error no define mi día.',
    'Esfuérzate y sé valiente.',
    'Lo único que controlo es lo que sigue.'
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
    return operar(almacen, 'readwrite', function (a) { return a.add(objeto); })
      .then(function (id) {
        avisarCambio(almacen, 'guardar', Object.assign({}, objeto, { id: id }));
        return id;
      });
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
    return operar(almacen, 'readwrite', function (a) { return a.put(objeto); })
      .then(function (resultado) {
        avisarCambio(almacen, 'guardar', objeto);
        return resultado;
      });
  }

  /** DELETE — borra un registro por su id. */
  function eliminar(almacen, id) {
    return operar(almacen, 'readwrite', function (a) { return a.delete(id); })
      .then(function (resultado) {
        avisarCambio(almacen, 'borrar', id);
        return resultado;
      });
  }

  /* ---------- 4b. Aviso de cambios (para el respaldo en la nube) ---------- */

  /*
     Cada vez que el CRUD local guarda o borra algo, se avisa a quien esté
     escuchando. Así nube.js puede repetir la misma operación en Firestore
     sin que las pantallas tengan que saber que existe una nube.

     Las operaciones masivas (restaurar un respaldo) se hacen "en silencio":
     si no, al bajar los datos de la nube se volverían a subir uno por uno.
  */
  let oyente = null;
  let silencio = 0;

  function avisarCambio(almacen, accion, valor) {
    if (!oyente || silencio > 0) return;
    try { oyente(almacen, accion, valor); } catch (error) { console.warn(error); }
  }

  function alCambiar(funcion) { oyente = funcion; }

  /** Ejecuta una tarea sin avisar de sus cambios. */
  function enSilencio(tarea) {
    silencio++;
    return Promise.resolve()
      .then(tarea)
      .then(function (r) { silencio--; return r; },
            function (e) { silencio--; throw e; });
  }

  /* ---------- 5. Atajos propios de Kairós ---------- */

  /** El perfil es un único registro, así que tiene sus propios atajos. */
  function guardarPerfil(datos) {
    const perfil = Object.assign({ clave: 'actual' }, datos);

    // "deporte" se mantiene como el deporte principal, para que el
    // resto del código y los respaldos viejos sigan funcionando.
    if (Array.isArray(perfil.deportes) && perfil.deportes.length > 0) {
      perfil.deporte = perfil.deportes[0];
    }
    return actualizar('perfil', perfil);
  }

  function leerPerfil() {
    return obtener('perfil', 'actual').then(migrarPerfil);
  }

  /*
     Migración. Las primeras versiones guardaban un solo deporte en
     "deporte". Ahora hay una lista en "deportes". En vez de obligar al
     usuario a volver a capturar su perfil, al leerlo lo convertimos al
     vuelo: si trae el campo viejo y no el nuevo, armamos la lista.
     Así nadie que ya usaba la app pierde nada.
  */
  function migrarPerfil(perfil) {
    if (!perfil) return perfil;

    if (!Array.isArray(perfil.deportes)) {
      perfil.deportes = perfil.deporte ? [perfil.deporte] : [];
    }
    return perfil;
  }

  /** Las sesiones se muestran de la más reciente a la más antigua. */
  function listarSesiones() {
    return listar('sesiones').then(function (sesiones) {
      return sesiones.sort(function (a, b) {
        return new Date(b.fecha) - new Date(a.fecha);
      });
    });
  }

  /*
     Siembra las frases "Para todos", las que no son de ningún deporte.
     En la pantalla de Frases se ven por separado de las de cada
     deporte, y en la rutina se mezclan con las del deporte del día.
  */
  function sembrarFrases() {
    return listar('frases').then(function (frases) {
      const yaHayGenericas = frases.some(function (frase) { return !frase.deporte; });
      if (yaHayGenericas) return frases;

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

  /* ---------- 6. Exportar e importar (RF10) ---------- */

  /*
     Como todo vive en el dispositivo, sin esto cambiar de celular
     significaría perder el historial. Estas dos funciones son la
     contrapartida honesta de no tener servidor.
  */

  const FORMATO = 1; // versión del archivo, por si el formato cambia

  /** Un Blob (la foto) no cabe en un JSON. Lo volvemos texto base64. */
  function blobATexto(blob) {
    return new Promise(function (resolver, rechazar) {
      const lector = new FileReader();
      lector.onload = function () { resolver(lector.result); };
      lector.onerror = function () { rechazar(lector.error); };
      lector.readAsDataURL(blob);
    });
  }

  /** Y al revés: de texto base64 de vuelta a Blob. */
  function textoABlob(texto) {
    // El texto tiene la forma "data:image/jpeg;base64,AAAA…"
    if (!texto.startsWith('data:')) throw new Error('La foto del archivo no es válida.');
    const partes = texto.split(',');
    const tipo = partes[0].slice('data:'.length).split(';')[0];
    const binario = atob(partes[1]);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
    return new Blob([bytes], { type: tipo });
  }

  /** Junta todo lo guardado en un solo objeto, listo para volverse archivo. */
  function exportar() {
    return Promise.all([leerPerfil(), listar('sesiones'), listar('frases')])
      .then(function (partes) {
        const perfil = partes[0] ? Object.assign({}, partes[0]) : null;
        const paquete = {
          formato: FORMATO,
          app: 'Kairós',
          exportado: new Date().toISOString(),
          perfil: perfil,
          sesiones: partes[1],
          frases: partes[2]
        };

        if (perfil && perfil.foto) {
          return blobATexto(perfil.foto).then(function (texto) {
            paquete.perfil.foto = texto;
            return paquete;
          });
        }
        return paquete;
      });
  }

  /**
   * Reemplaza TODO lo que hay con el contenido del archivo.
   * Revisa antes que el archivo tenga la forma correcta, para no
   * dejar la base a medias con datos de cualquier otro lado.
   */
  function importar(paquete) {
    return enSilencio(function () { return importarAhora(paquete); });
  }

  function importarAhora(paquete) {
    if (!paquete || paquete.app !== 'Kairós') {
      return Promise.reject(new Error('El archivo no es un respaldo de Kairós.'));
    }
    if (paquete.formato > FORMATO) {
      return Promise.reject(new Error('El archivo viene de una versión más nueva de la app.'));
    }
    if (!Array.isArray(paquete.sesiones) || !Array.isArray(paquete.frases)) {
      return Promise.reject(new Error('El archivo está incompleto o dañado.'));
    }

    function vaciar(almacen) {
      return operar(almacen, 'readwrite', function (a) { return a.clear(); });
    }

    return Promise.all([vaciar('sesiones'), vaciar('frases'), vaciar('perfil')])
      .then(function () {
        const tareas = [];

        paquete.sesiones.forEach(function (sesion) {
          tareas.push(actualizar('sesiones', sesion));
        });
        paquete.frases.forEach(function (frase) {
          tareas.push(actualizar('frases', frase));
        });

        if (paquete.perfil) {
          const perfil = Object.assign({}, paquete.perfil);
          if (typeof perfil.foto === 'string') perfil.foto = textoABlob(perfil.foto);
          tareas.push(guardarPerfil(perfil));
        }

        return Promise.all(tareas);
      })
      .then(function () {
        return {
          sesiones: paquete.sesiones.length,
          frases: paquete.frases.length
        };
      });
  }

  /* ---------- 7. Lo que queda disponible para app.js ---------- */
  return {
    alCambiar: alCambiar,
    enSilencio: enSilencio,
    blobATexto: blobATexto,
    textoABlob: textoABlob,
    exportar: exportar,
    importar: importar,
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
