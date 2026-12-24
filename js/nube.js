/* ============================================================
   KAIRÓS — nube.js
   Respaldo opcional en Firebase y lectura de sesiones con Gemini.

   Principio de diseño: la app sigue siendo LOCAL PRIMERO.
   Todo se guarda en el teléfono (IndexedDB) y funciona sin internet.
   La nube es un respaldo que el usuario activa si quiere, con su
   propia cuenta. La IA es un botón que el usuario toca si quiere,
   y antes de enviar se le dice exactamente qué se va a enviar.

   Servicios de Google que usa:
   - Firebase Authentication: cuenta con correo y contraseña.
   - Cloud Firestore: copia de sesiones, frases y perfil.
   - Firebase AI Logic: llama a Gemini sin exponer ninguna llave.
   - Firebase App Check (reCAPTCHA v3): solo la app real puede
     usar la IA; alguien que copie la configuración no puede.

   El SDK de Firebase vive en js/vendor/firebase.mjs y solo se
   descarga la primera vez que se usa la nube o la IA.
   ============================================================ */

const NUBE = (function () {

  /* ---------- 1. Configuración ---------- */

  /*
     Se copia de la consola de Firebase: Configuración del proyecto →
     Tus apps → App web. Estos datos NO son secretos: identifican el
     proyecto, y la seguridad la ponen las reglas de Firestore y App
     Check. Aun así, nunca se pone aquí ninguna llave secreta.
  */
  const CONFIG = {
    apiKey: 'AIzaSyBQQyBi4_PCdREbBO6ZnsUtw3pBDbMI4Us',
    authDomain: 'kairos-9eea1.firebaseapp.com',
    projectId: 'kairos-9eea1',
    storageBucket: 'kairos-9eea1.firebasestorage.app',
    messagingSenderId: '534720303945',
    appId: '1:534720303945:web:aeb9b5d82a44abc4acc098'
  };

  // Clave de SITIO de reCAPTCHA (la pública). La secreta va solo en
  // la consola de Firebase, en App Check, nunca en el código.
  const RECAPTCHA_CLAVE_SITIO = '6Ld-s08uAAAAAL2LUx4G9sk9pGRL-M2RUVZIXryK';

  // 'v3' si la clave se creó en google.com/recaptcha/admin;
  // 'enterprise' si se creó en la consola de Google Cloud.
  const RECAPTCHA_TIPO = 'enterprise';

  // Modelo de Gemini. Verificado como estable en la documentación de
  // Firebase AI Logic (dic. 2026). Si Google lo retira, solo se cambia aquí.
  const MODELO = 'gemini-3.5-flash-lite';

  const CLAVE_COLA = 'kairos.nube.cola';
  const CLAVE_ULTIMO = 'kairos.nube.ultimo';
  const ALMACENES = ['sesiones', 'frases', 'perfil'];

  /* ---------- 2. Carga perezosa de Firebase ---------- */

  let fb = null;
  let app = null, auth = null, db = null, ai = null;
  let usuario = null;
  let cargando = null;
  const oyentes = [];

  function configurada() {
    return !!(CONFIG.apiKey && CONFIG.projectId && CONFIG.appId);
  }

  function iaDisponible() {
    return configurada() && !!RECAPTCHA_CLAVE_SITIO;
  }

  function cargar() {
    if (!configurada()) return Promise.reject(new Error('La nube no está configurada.'));
    if (cargando) return cargando;

    // Ruta fija: un import() con una ruta armada en tiempo de ejecución
    // podría, en teoría, cargar código de otro lado. Así no hay forma.
    cargando = import('./vendor/firebase.mjs').then(function (m) {
      fb = m;
      app = m.initializeApp(CONFIG);

      if (RECAPTCHA_CLAVE_SITIO) {
        // En localhost, App Check imprime en la consola un token de
        // depuración que se registra en la consola de Firebase.
        const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
        if (local) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;

        const Proveedor = RECAPTCHA_TIPO === 'enterprise'
          ? m.ReCaptchaEnterpriseProvider
          : m.ReCaptchaV3Provider;

        m.initializeAppCheck(app, {
          provider: new Proveedor(RECAPTCHA_CLAVE_SITIO),
          isTokenAutoRefreshEnabled: true
        });
      }

      auth = m.getAuth(app);
      db = m.getFirestore(app);

      return new Promise(function (listo) {
        let primera = true;
        m.onAuthStateChanged(auth, function (u) {
          usuario = u;
          avisarEstado();
          if (u) vaciarCola();
          if (primera) { primera = false; listo(m); }
        });
      });
    }).catch(function (error) {
      cargando = null;
      throw error;
    });

    return cargando;
  }

  /* ---------- 3. Estado y avisos para la pantalla ---------- */

  function estado() {
    return {
      configurada: configurada(),
      ia: iaDisponible(),
      conectado: !!usuario,
      correo: usuario ? usuario.email : '',
      pendientes: leerCola().length,
      ultimo: localStorage.getItem(CLAVE_ULTIMO) || ''
    };
  }

  function alCambiarEstado(funcion) { oyentes.push(funcion); }

  function avisarEstado() {
    const e = estado();
    oyentes.forEach(function (f) { try { f(e); } catch (error) { console.warn(error); } });
  }

  /* ---------- 4. Cuenta ---------- */

  /*
     Los mensajes de Firebase vienen en inglés y con códigos técnicos.
     Aquí se traducen los que el usuario puede provocar.
  */
  function mensajeDeError(error) {
    const codigo = (error && error.code) || '';
    const mensajes = {
      'auth/invalid-email': 'Ese correo no es válido.',
      'auth/missing-password': 'Escribe tu contraseña.',
      'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
      'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Inicia sesión.',
      'auth/invalid-credential': 'Correo o contraseña incorrectos.',
      'auth/user-not-found': 'Correo o contraseña incorrectos.',
      'auth/wrong-password': 'Correo o contraseña incorrectos.',
      'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
      'auth/network-request-failed': 'Sin conexión a internet.',
      'permission-denied': 'La nube rechazó la operación.',
      'unavailable': 'Sin conexión a internet.'
    };
    if (mensajes[codigo]) return mensajes[codigo];
    if (/app-check|appCheck/i.test(codigo + (error && error.message))) {
      return 'No se pudo verificar la app. Intenta de nuevo en un momento.';
    }
    return 'Algo falló al conectar con la nube.';
  }

  // Si esta marca existe, el respaldo está activo en ESTE teléfono.
  const CLAVE_ACTIVA = 'kairos.nube.activa';

  function activar() { localStorage.setItem(CLAVE_ACTIVA, 'si'); }

  function crearCuenta(correo, contrasena) {
    return cargar().then(function () {
      return fb.createUserWithEmailAndPassword(auth, correo, contrasena);
    }).then(function (r) { activar(); return r; });
  }

  function iniciarSesion(correo, contrasena) {
    return cargar().then(function () {
      return fb.signInWithEmailAndPassword(auth, correo, contrasena);
    }).then(function (r) { activar(); return r; });
  }

  function cerrarSesion() {
    localStorage.removeItem(CLAVE_ACTIVA);
    localStorage.removeItem(CLAVE_COLA);
    localStorage.removeItem(CLAVE_ULTIMO);
    if (!auth) { avisarEstado(); return Promise.resolve(); }
    return fb.signOut(auth).then(avisarEstado);
  }

  function recuperarContrasena(correo) {
    return cargar().then(function () { return fb.sendPasswordResetEmail(auth, correo); });
  }

  /* ---------- 5. Del formato local al de Firestore y de regreso ---------- */

  // Cada usuario tiene su rama: usuarios/{uid}/{sesiones|frases|perfil}/{id}
  function referencia(almacen, id) {
    return fb.doc(db, 'usuarios', usuario.uid, almacen, String(id));
  }

  function idDe(almacen, registro) {
    return almacen === 'perfil' ? (registro.clave || 'actual') : registro.id;
  }

  /*
     Firestore no acepta valores undefined ni archivos binarios. La foto
     de perfil (un Blob) viaja como texto base64, igual que en el
     respaldo en archivo.
  */
  function aDocumento(registro) {
    const copia = Object.assign({}, registro);
    const foto = copia.foto;
    delete copia.foto;
    const limpio = JSON.parse(JSON.stringify(copia));

    if (foto instanceof Blob) {
      return DB.blobATexto(foto).then(function (texto) {
        limpio.foto = texto;
        return limpio;
      });
    }
    if (typeof foto === 'string') limpio.foto = foto;
    return Promise.resolve(limpio);
  }

  function deDocumento(almacen, datos) {
    const registro = Object.assign({}, datos);
    if (almacen === 'perfil' && typeof registro.foto === 'string') {
      registro.foto = DB.textoABlob(registro.foto);
    }
    return registro;
  }

  /* ---------- 6. Espejo del CRUD con cola sin conexión ---------- */

  /*
     Cada operación del CRUD local se anota en una cola guardada en el
     teléfono. Si hay internet y sesión, se sube en seguida; si no, se
     queda en la cola y se sube en cuanto haya conexión. De cada
     registro solo importa su última operación, así que la cola nunca
     crece más que el número de registros.
  */
  function leerCola() {
    try { return JSON.parse(localStorage.getItem(CLAVE_COLA)) || []; }
    catch (error) { return []; }
  }

  function guardarCola(cola) {
    localStorage.setItem(CLAVE_COLA, JSON.stringify(cola));
  }

  function anotar(almacen, accion, valor) {
    if (ALMACENES.indexOf(almacen) === -1) return;

    const id = accion === 'borrar' ? valor : idDe(almacen, valor);
    const cola = leerCola().filter(function (op) {
      return !(op.almacen === almacen && String(op.id) === String(id));
    });
    cola.push({ almacen: almacen, accion: accion, id: id });
    guardarCola(cola);
    avisarEstado();
    programarVaciado();
  }

  let temporizador = null;
  function programarVaciado() {
    clearTimeout(temporizador);
    temporizador = setTimeout(vaciarCola, 1500);
  }

  let vaciando = false;

  /*
     Sube la cola. Para cada operación se lee el registro ACTUAL del
     teléfono: así, si algo se editó tres veces sin internet, solo se
     sube su versión final.
  */
  function vaciarCola() {
    if (vaciando || !usuario || !navigator.onLine) return Promise.resolve();
    const cola = leerCola();
    if (cola.length === 0) return Promise.resolve();

    vaciando = true;

    return cola.reduce(function (cadena, op) {
      return cadena.then(function () {
        if (op.accion === 'borrar') {
          return fb.deleteDoc(referencia(op.almacen, op.id)).then(function () { return op; });
        }
        return DB.obtener(op.almacen, op.id).then(function (registro) {
          if (!registro) return fb.deleteDoc(referencia(op.almacen, op.id)).then(function () { return op; });
          return aDocumento(registro).then(function (documento) {
            return fb.setDoc(referencia(op.almacen, op.id), documento);
          }).then(function () { return op; });
        });
      }).then(function (hecha) {
        // Se quita de la cola solo lo que ya subió.
        guardarCola(leerCola().filter(function (x) {
          return !(x.almacen === hecha.almacen && String(x.id) === String(hecha.id));
        }));
      });
    }, Promise.resolve())
      .then(function () {
        localStorage.setItem(CLAVE_ULTIMO, new Date().toISOString());
      })
      .catch(function (error) {
        console.warn('No se pudo subir la cola:', error);
      })
      .then(function () {
        vaciando = false;
        avisarEstado();
      });
  }

  /* ---------- 7. Respaldar todo, restaurar y borrar la nube ---------- */

  /** Cuántos registros hay en la nube. */
  function contarNube() {
    return Promise.all(ALMACENES.map(function (almacen) {
      return fb.getDocs(fb.collection(db, 'usuarios', usuario.uid, almacen))
        .then(function (r) { return r.size; });
    })).then(function (n) {
      return { sesiones: n[0], frases: n[1], perfil: n[2] };
    });
  }

  /** Sube todo lo del teléfono y borra de la nube lo que ya no existe aquí. */
  function subirTodo() {
    return Promise.all([
      DB.listar('sesiones'), DB.listar('frases'), DB.leerPerfil(),
      Promise.all(ALMACENES.map(function (a) {
        return fb.getDocs(fb.collection(db, 'usuarios', usuario.uid, a));
      }))
    ]).then(function (r) {
      const locales = { sesiones: r[0], frases: r[1], perfil: r[2] ? [r[2]] : [] };
      const remotos = r[3];
      const operaciones = [];

      ALMACENES.forEach(function (almacen, i) {
        const ids = locales[almacen].map(function (x) { return String(idDe(almacen, x)); });
        locales[almacen].forEach(function (registro) {
          operaciones.push(aDocumento(registro).then(function (documento) {
            return { tipo: 'guardar', ref: referencia(almacen, idDe(almacen, registro)), datos: documento };
          }));
        });
        remotos[i].forEach(function (d) {
          if (ids.indexOf(d.id) === -1) {
            operaciones.push(Promise.resolve({ tipo: 'borrar', ref: d.ref }));
          }
        });
      });

      return Promise.all(operaciones);
    }).then(function (operaciones) {
      // Firestore acepta hasta 500 escrituras por lote.
      const lotes = [];
      for (let i = 0; i < operaciones.length; i += 450) lotes.push(operaciones.slice(i, i + 450));

      return lotes.reduce(function (cadena, lote) {
        return cadena.then(function () {
          const batch = fb.writeBatch(db);
          lote.forEach(function (op) {
            if (op.tipo === 'borrar') batch.delete(op.ref);
            else batch.set(op.ref, op.datos);
          });
          return batch.commit();
        });
      }, Promise.resolve()).then(function () { return operaciones.length; });
    }).then(function (total) {
      guardarCola([]);
      localStorage.setItem(CLAVE_ULTIMO, new Date().toISOString());
      avisarEstado();
      return total;
    });
  }

  /** Baja la nube y REEMPLAZA lo que hay en el teléfono. */
  function restaurar() {
    return Promise.all(ALMACENES.map(function (almacen) {
      return fb.getDocs(fb.collection(db, 'usuarios', usuario.uid, almacen));
    })).then(function (r) {
      const datos = r.map(function (resultado, i) {
        const lista = [];
        resultado.forEach(function (d) { lista.push(deDocumento(ALMACENES[i], d.data())); });
        return lista;
      });

      // Se reutiliza el mismo importador que el respaldo en archivo.
      return DB.importar({
        app: 'Kairós',
        formato: 1,
        sesiones: datos[0],
        frases: datos[1],
        perfil: datos[2][0] || null
      });
    }).then(function (resumen) {
      guardarCola([]);
      localStorage.setItem(CLAVE_ULTIMO, new Date().toISOString());
      avisarEstado();
      return resumen;
    });
  }

  /** Borra el respaldo de la nube y cierra la sesión. El teléfono no se toca. */
  function borrarNube() {
    return Promise.all(ALMACENES.map(function (almacen) {
      return fb.getDocs(fb.collection(db, 'usuarios', usuario.uid, almacen));
    })).then(function (r) {
      const refs = [];
      r.forEach(function (resultado) { resultado.forEach(function (d) { refs.push(d.ref); }); });

      const lotes = [];
      for (let i = 0; i < refs.length; i += 450) lotes.push(refs.slice(i, i + 450));
      return lotes.reduce(function (cadena, lote) {
        return cadena.then(function () {
          const batch = fb.writeBatch(db);
          lote.forEach(function (ref) { batch.delete(ref); });
          return batch.commit();
        });
      }, Promise.resolve()).then(function () { return refs.length; });
    }).then(function (total) {
      return cerrarSesion().then(function () { return total; });
    });
  }

  /* ---------- 8. Lectura de la sesión con Gemini ---------- */

  /*
     Instrucciones fijas para el modelo. Dejan claro el tono, la
     extensión y los límites: no diagnostica, no da indicaciones
     médicas, y si el texto sugiere que la persona está en riesgo, la
     anima a buscar a alguien de confianza o a un profesional.
  */
  function instrucciones(conFe) {
    const base = [
      'Eres el acompañante mental de Kairós, una app para deportistas.',
      'Recibes los datos de UNA sesión: cómo llegó el deportista (escala 1 a 5),',
      'sus horas de sueño, su rendimiento autoevaluado (1 a 10) y su reflexión.',
      'Responde en español de México, hablando de tú, en máximo 90 palabras y sin títulos ni listas.',
      'Primero, una observación concreta que conecte sus números con lo que escribió.',
      'Después, una sola acción concreta y pequeña para su siguiente competencia.',
      'No inventes datos que no estén en la sesión. No diagnostiques ni des consejos médicos,',
      'de nutrición o de medicamentos. No uses lenguaje de psicólogo clínico.',
      'Si el texto sugiere que la persona podría hacerse daño o está en crisis, no des consejos',
      'deportivos: anímala con calidez a hablar hoy con alguien de confianza o con un profesional.'
    ];
    if (conFe) {
      base.push(
        'El deportista activó el módulo de fe cristiana. Puedes cerrar con UNA frase breve que le',
        'recuerde que su valor no depende del resultado y que puede confiar en Dios.',
        'No cites versículos bíblicos ni hables de doctrina.'
      );
    }
    return base.join(' ');
  }

  /** Lo que se le manda a Gemini. Nunca el nombre ni la foto. */
  function resumenParaIA(sesion) {
    const lineas = [
      'Deporte: ' + (sesion.deporte || 'no indicado'),
      'Antes de competir: ansiedad ' + sesion.ansiedad + '/5, energía ' + sesion.energia +
        '/5, confianza ' + sesion.confianza + '/5, sueño ' + sesion.sueno + ' horas.',
      'Rendimiento autoevaluado: ' + (sesion.rendimiento != null ? sesion.rendimiento + '/10' : 'sin dato'),
      'Cómo se sintió al terminar (1 a 5): ' + (sesion.animo != null ? sesion.animo : 'sin dato'),
      'Qué salió bien: ' + (sesion.bien || '(vacío)'),
      'Qué mejorar: ' + (sesion.mejorar || '(vacío)')
    ];
    return lineas.join('\n');
  }

  /** Un Error con código, para que mensajeDeError sepa qué decir. */
  function errorConCodigo(codigo, mensaje) {
    const error = new Error(mensaje);
    error.code = codigo;
    return error;
  }

  function leerSesion(sesion, conFe) {
    if (!iaDisponible()) return Promise.reject(new Error('La IA no está configurada.'));
    if (!navigator.onLine) return Promise.reject(errorConCodigo('unavailable', 'Sin conexión.'));

    return cargar().then(function () {
      if (!ai) ai = fb.getAI(app, { backend: new fb.GoogleAIBackend() });

      const modelo = fb.getGenerativeModel(ai, {
        model: MODELO,
        systemInstruction: instrucciones(conFe),
        generationConfig: { maxOutputTokens: 300, temperature: 0.6 }
      });

      // Si Gemini tarda demasiado, se avisa en vez de dejar al usuario esperando.
      const limite = new Promise(function (_, rechazar) {
        setTimeout(function () { rechazar(errorConCodigo('deadline-exceeded', 'Gemini tardó demasiado.')); }, 30000);
      });
      return Promise.race([modelo.generateContent(resumenParaIA(sesion)), limite]);
    }).then(function (respuesta) {
      const texto = (respuesta.response.text() || '').trim();
      if (!texto) throw new Error('La IA no devolvió texto.');
      return { texto: texto, fecha: new Date().toISOString(), modelo: MODELO };
    });
  }

  /* ---------- 9. Arranque ---------- */

  function iniciar() {
    if (!configurada()) return;

    // Todo cambio del CRUD local se anota para la nube…
    DB.alCambiar(function (almacen, accion, valor) {
      // …pero solo si el usuario activó el respaldo en este teléfono.
      if (localStorage.getItem(CLAVE_ACTIVA) === 'si') anotar(almacen, accion, valor);
    });

    window.addEventListener('online', vaciarCola);

    // Si el respaldo estaba activo, se carga Firebase para retomar la sesión.
    if (localStorage.getItem(CLAVE_ACTIVA) === 'si') {
      cargar().catch(function (error) { console.warn('Nube no disponible:', error); });
    }
  }

  return {
    iniciar: iniciar,
    configurada: configurada,
    iaDisponible: iaDisponible,
    estado: estado,
    alCambiarEstado: alCambiarEstado,
    mensajeDeError: mensajeDeError,
    crearCuenta: crearCuenta,
    iniciarSesion: iniciarSesion,
    cerrarSesion: cerrarSesion,
    recuperarContrasena: recuperarContrasena,
    contarNube: function () { return cargar().then(contarNube); },
    subirTodo: function () { return cargar().then(subirTodo); },
    restaurar: function () { return cargar().then(restaurar); },
    borrarNube: function () { return cargar().then(borrarNube); },
    vaciarCola: vaciarCola,
    leerSesion: leerSesion,
    // Solo para pruebas: permite ver qué se le enviaría a la IA.
    _resumenParaIA: resumenParaIA,
    _instrucciones: instrucciones
  };

})();
