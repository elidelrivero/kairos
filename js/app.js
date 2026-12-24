/* ============================================================
   KAIRÓS — app.js
   Etapa 4.1 y 4.2: estructura y navegación.
   Etapa 4.3 y 4.4: base de datos local y CRUD.

   Todo vive en una sola página (index.html); lo que cambia es
   qué <section class="screen"> está visible.
   SPA (Single Page Application).

   Los datos se guardan con las funciones de db.js, que envuelve
   IndexedDB. Aquí solo pedimos: DB.crear, DB.listar, DB.actualizar
   y DB.eliminar.
   ============================================================ */

/* ============================================================
   1. EL ENRUTADOR
   ============================================================ */

const PANTALLAS = [
  'perfil', 'inicio', 'checkin', 'rutina',
  'reflexion', 'historial', 'progreso', 'frases', 'ajustes'
];

const PANTALLA_INICIAL = 'perfil';

// Qué hay que repintar al entrar a cada pantalla.
// Se llena más abajo, cuando esas funciones ya existen.
const AL_MOSTRAR = {};

/** Lee la dirección actual (#/inicio) y devuelve el id de la pantalla. */
function rutaActual() {
  const id = window.location.hash.replace(/^#\/?/, '');
  return PANTALLAS.includes(id) ? id : PANTALLA_INICIAL;
}

/** Muestra una pantalla y esconde las demás. */
function mostrarPantalla(id) {
  // Si salimos de la reflexión, dejamos de estar editando una sesión.
  if (id !== 'reflexion') sesionEditando = null;

  // Si salimos de la rutina, paramos los temporizadores.
  if (id !== 'rutina') detenerRutina();

  const pantallas = document.querySelectorAll('.screen');
  let activa = null;

  pantallas.forEach(function (pantalla) {
    const esta = pantalla.id === id;
    pantalla.classList.toggle('is-active', esta);
    if (esta) activa = pantalla;
  });

  if (!activa) {
    console.warn('No existe la pantalla:', id);
    return;
  }

  // Tema claro u oscuro según la pantalla (la rutina es oscura).
  document.body.dataset.tema = activa.dataset.tema || 'claro';

  // La barra de navegación solo se ve en las pantallas principales.
  const conTabbar = activa.dataset.tabs === 'si';
  document.getElementById('tabbar').hidden = !conTabbar;
  document.body.classList.toggle('con-tabbar', conTabbar);

  // Marcar la pestaña activa.
  document.querySelectorAll('.tabbar a').forEach(function (enlace) {
    const esta = enlace.getAttribute('href') === '#/' + id;
    enlace.classList.toggle('is-active', esta);
    if (esta) {
      enlace.setAttribute('aria-current', 'page');
    } else {
      enlace.removeAttribute('aria-current');
    }
  });

  window.scrollTo(0, 0);
  document.title = 'Kairós · ' + (activa.dataset.titulo || '');

  // Traer de la base lo que esta pantalla necesita mostrar.
  if (Object.prototype.hasOwnProperty.call(AL_MOSTRAR, id)) AL_MOSTRAR[id]();
}

window.addEventListener('hashchange', function () {
  mostrarPantalla(rutaActual());
});

function irA(pantalla) {
  window.location.hash = '#/' + pantalla;
}

/* ============================================================
   2. UTILIDADES
   ============================================================ */

/** Crea un elemento con su clase y su texto, sin riesgo de inyección. */
function nodo(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined && texto !== null) elemento.textContent = texto;
  return elemento;
}

/*
   Los íconos se construyen como elementos SVG, sin pasar por innerHTML.
   Aunque su texto es fijo y no hay riesgo hoy, innerHTML es justo el
   patrón por el que entra el XSS, y los analizadores estáticos (con razón)
   lo marcan. Así no queda ninguno en el código.
*/
const ICONOS = {
  editar: ['M4 20h4L18.5 9.5l-4-4L4 16z'],
  borrar: ['M4 7h16M9 7V5h6v2M6.5 7l1 13h9l1-13']
};

function crearIcono(nombre) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  const atributos = {
    width: '18', height: '18', viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', 'stroke-width': '1.6',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'
  };
  Object.keys(atributos).forEach(function (clave) { svg.setAttribute(clave, atributos[clave]); });

  const trazos = Object.prototype.hasOwnProperty.call(ICONOS, nombre) ? ICONOS[nombre] : [];
  trazos.forEach(function (d) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });
  return svg;
}

function botonIcono(icono, etiqueta, alPulsar) {
  const boton = nodo('button', 'icono-btn');
  boton.type = 'button';
  boton.setAttribute('aria-label', etiqueta);
  boton.appendChild(crearIcono(icono));
  boton.addEventListener('click', alPulsar);
  return boton;
}

/** Mensaje breve en la parte baja de la pantalla. */
let avisoTemporizador = null;
function avisar(mensaje) {
  const aviso = document.getElementById('aviso');
  if (!aviso) return;
  aviso.textContent = mensaje;
  aviso.hidden = false;
  clearTimeout(avisoTemporizador);
  avisoTemporizador = setTimeout(function () { aviso.hidden = true; }, 2600);
}

/** "Hoy", "Ayer" o "14 de dic". */
function formatearFecha(iso) {
  const fecha = new Date(iso);
  const hoy = new Date();
  const ayer = new Date();
  ayer.setDate(hoy.getDate() - 1);

  const mismoDia = function (a, b) {
    return a.getFullYear() === b.getFullYear() &&
           a.getMonth() === b.getMonth() &&
           a.getDate() === b.getDate();
  };

  if (mismoDia(fecha, hoy)) return 'Hoy';
  if (mismoDia(fecha, ayer)) return 'Ayer';
  return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

/** Lee el valor marcado de un grupo de radios. */
function valorRadio(formulario, nombre) {
  const marcado = formulario.querySelector('input[name="' + nombre + '"]:checked');
  return marcado ? Number(marcado.value) : null;
}

/** Marca un radio por su valor. */
function marcarRadio(formulario, nombre, valor) {
  const radio = formulario.querySelector(
    'input[name="' + nombre + '"][value="' + valor + '"]'
  );
  if (radio) radio.checked = true;
}

/** Promedio de una lista de números, redondeado a un decimal. */
function promedio(numeros) {
  const validos = numeros.filter(function (n) { return typeof n === 'number'; });
  if (validos.length === 0) return null;
  const suma = validos.reduce(function (a, b) { return a + b; }, 0);
  return Math.round((suma / validos.length) * 10) / 10;
}

/* ============================================================
   3. PERFIL
   ============================================================ */

function activarPerfil() {
  const formulario = document.getElementById('form-perfil');
  if (!formulario) return;

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const perfil = {
      nombre: formulario.nombre.value.trim(),
      deportes: [nombreBonito(formulario.deporte.value.trim())],
      fe: formulario.fe.checked
    };

    DB.guardarPerfil(perfil)
      .then(cargarDeportes)
      .then(sembrarLoQueFalte)
      .then(function () { irA('inicio'); })
      .catch(function (error) {
        console.error(error);
        avisar('No se pudo guardar tu perfil.');
      });
  });
}

/** Como valorRadio, pero para valores de texto. */
function valorRadioTexto(formulario, nombre) {
  const marcado = formulario.querySelector('input[name="' + nombre + '"]:checked');
  return marcado ? marcado.value : null;
}

/* ============================================================
   2b. APARIENCIA — claro, oscuro o lo que diga el sistema
   ============================================================ */

/*
   El tema se guarda en localStorage y no solo en el perfil, porque
   hay que aplicarlo apenas arranca la app: esperar a que IndexedDB
   abra provocaría un destello blanco antes de oscurecer la pantalla.
   El perfil guarda la preferencia de todas formas, para que viaje
   junto con el respaldo.
*/
const CLAVE_MODO = 'kairos.modo';

/** Lo que el sistema operativo del usuario prefiere ahora mismo. */
function sistemaEnOscuro() {
  return window.matchMedia &&
         window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Pinta la app según la preferencia: 'auto', 'claro' u 'oscuro'. */
function aplicarModo(modo) {
  const elegido = modo || localStorage.getItem(CLAVE_MODO) || 'auto';
  const oscuro = elegido === 'oscuro' || (elegido === 'auto' && sistemaEnOscuro());

  document.body.dataset.modo = oscuro ? 'oscuro' : 'claro';
  localStorage.setItem(CLAVE_MODO, elegido);

  // El color de la barra del navegador también acompaña al tema.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', oscuro ? '#1A161F' : '#FDF8F3');

  // Las gráficas leen sus colores al dibujarse: si están en pantalla, se redibujan.
  if (typeof GRAFICAS !== 'undefined' && document.querySelector('#progreso.is-active')) {
    GRAFICAS.pintar();
  }
}

/** En automático, seguimos al sistema aunque cambie con la app abierta. */
function escucharSistema() {
  if (!window.matchMedia) return;
  const consulta = window.matchMedia('(prefers-color-scheme: dark)');
  const alCambiar = function () {
    if ((localStorage.getItem(CLAVE_MODO) || 'auto') === 'auto') aplicarModo('auto');
  };
  if (consulta.addEventListener) consulta.addEventListener('change', alCambiar);
  else if (consulta.addListener) consulta.addListener(alCambiar);
}

/* ============================================================
   3a. DEPORTES — la lista que comparten varias pantallas
   ============================================================ */

/*
   Un deportista puede practicar más de una disciplina, y lo que le
   funciona en una no siempre aplica en la otra. Cada sesión y cada
   frase guardan a qué deporte pertenecen.

   Regla de diseño: si solo hay un deporte, nada de esto se ve. Los
   selectores y las etiquetas aparecen únicamente cuando hacen falta,
   para no estorbarle a quien practica una sola disciplina.
*/

// Se guarda en memoria para no consultar la base en cada repintado.
let deportesActuales = [];

function cargarDeportes() {
  return DB.leerPerfil().then(function (perfil) {
    deportesActuales = (perfil && perfil.deportes) || [];
    return deportesActuales;
  });
}

function variosDeportes() {
  return deportesActuales.length > 1;
}

function deportePrincipal() {
  return deportesActuales[0] || '';
}

/**
 * Llena un <select> con los deportes del perfil.
 * @param {string} [etiquetaTodos] si se pasa, agrega una opción vacía al inicio
 */
function llenarSelectDeportes(select, etiquetaTodos) {
  if (!select) return;
  const elegido = select.value;
  select.innerHTML = '';

  if (etiquetaTodos) {
    const todos = nodo('option', null, etiquetaTodos);
    todos.value = '';
    select.appendChild(todos);
  }

  deportesActuales.forEach(function (deporte) {
    const opcion = nodo('option', null, deporte);
    opcion.value = deporte;
    select.appendChild(opcion);
  });

  // Si lo que estaba elegido sigue existiendo, lo respetamos.
  if (elegido && deportesActuales.indexOf(elegido) !== -1) select.value = elegido;
}

/**
 * Recorre los deportes del perfil y siembra las frases de los que
 * todavía no tengan ninguna. Se ejecuta en cada arranque porque los
 * deportes pueden venir de antes de que el catálogo existiera.
 */
function sembrarLoQueFalte() {
  if (deportesActuales.length === 0) return Promise.resolve();

  // Las de "Para todos" se siembran siempre. Antes estorbaban porque se
  // mezclaban con las del deporte; ahora cada grupo se ve por separado.
  return deportesActuales.reduce(function (cadena, deporte) {
    return cadena.then(function () { return sembrarFrasesDe(deporte); });
  }, DB.sembrarFrases());
}

/**
 * Si el catálogo reconoce lo que escribió el usuario, devolvemos el
 * nombre bien escrito. Así "box" se guarda como "Boxeo" y "basket"
 * como "Básquetbol": las etiquetas y los avisos se ven decentes, y
 * de paso dos formas de escribir el mismo deporte dejan de contar
 * como deportes distintos. Si no está en el catálogo, se respeta
 * tal cual lo escribió.
 */
function nombreBonito(deporte) {
  const entrada = CATALOGO.buscar(deporte);
  return entrada ? entrada.nombre : deporte;
}

/**
 * Siembra las frases de arranque del deporte, si está en el catálogo.
 * No vuelve a sembrar si ese deporte ya tiene frases: así, quitar y
 * volver a agregar un deporte no llena la lista de duplicados.
 * @returns {Promise<number>} cuántas frases agregó
 */
function sembrarFrasesDe(deporte) {
  const frasesNuevas = CATALOGO.frasesDe(deporte);

  // Deporte fuera del catálogo: no inventamos frases suyas, pero sí nos
  // aseguramos de que existan las de respaldo para que la rutina nunca
  // se quede en blanco. La invitación de la pantalla Frases hace el resto.
  if (frasesNuevas.length === 0) {
    return DB.sembrarFrases().then(function () { return 0; });
  }

  return DB.listar('frases').then(function (frases) {
    const yaTiene = frases.some(function (frase) { return frase.deporte === deporte; });
    if (yaTiene) return 0;

    const siembra = frasesNuevas.map(function (texto) {
      return DB.crear('frases', {
        texto: texto,
        deporte: deporte,
        creada: new Date().toISOString(),
        favorita: false
      });
    });

    return Promise.all(siembra).then(function () { return frasesNuevas.length; });
  });
}

/** La etiqueta que marca a qué deporte pertenece una sesión o una frase. */
function insigniaDeporte(deporte) {
  if (!deporte || !variosDeportes()) return null;
  return nodo('span', 'insignia', deporte);
}

/* ============================================================
   3b. AJUSTES — editar el perfil cuando ya existe
   ============================================================ */

// Dirección temporal de la foto guardada. El navegador la crea para
// poder mostrar un archivo binario, y hay que liberarla a mano.
let fotoURL = null;

/** Pinta un avatar: la foto si la hay, si no la inicial del nombre. */
function pintarAvatar(elemento, perfil) {
  if (!elemento) return;

  if (perfil && perfil.foto) {
    if (fotoURL) URL.revokeObjectURL(fotoURL);
    fotoURL = URL.createObjectURL(perfil.foto);
    elemento.style.backgroundImage = 'url("' + fotoURL + '")';
    elemento.textContent = '';
  } else {
    elemento.style.backgroundImage = '';
    elemento.textContent = perfil && perfil.nombre
      ? perfil.nombre.charAt(0).toUpperCase()
      : 'K';
  }
}

/**
 * Recorta la imagen a un cuadrado y la reduce a 256 px antes de
 * guardarla. Una foto de celular pesa varios megabytes; así queda
 * en unas decenas de kilobytes y la base no se infla.
 */
function prepararFoto(archivo) {
  return new Promise(function (resolver, rechazar) {
    const imagen = new Image();
    const temporal = URL.createObjectURL(archivo);

    imagen.onload = function () {
      const lado = Math.min(imagen.width, imagen.height);
      const lienzo = document.createElement('canvas');
      lienzo.width = 256;
      lienzo.height = 256;

      lienzo.getContext('2d').drawImage(
        imagen,
        (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado,
        0, 0, 256, 256
      );

      URL.revokeObjectURL(temporal);
      lienzo.toBlob(function (blob) {
        blob ? resolver(blob) : rechazar(new Error('No se pudo procesar la imagen'));
      }, 'image/jpeg', 0.85);
    };

    imagen.onerror = function () {
      URL.revokeObjectURL(temporal);
      rechazar(new Error('No se pudo leer la imagen'));
    };

    imagen.src = temporal;
  });
}

function pintarAjustes() {
  pintarNube(NUBE.estado());
  const formulario = document.getElementById('form-ajustes');
  if (!formulario) return;

  DB.leerPerfil().then(function (perfil) {
    perfil = perfil || {};
    formulario.nombre.value = perfil.nombre || '';
    formulario.fe.checked = perfil.fe !== false;
    marcarRadio(formulario, 'modo', localStorage.getItem(CLAVE_MODO) || 'auto');

    pintarAvatar(document.getElementById('ajustes-avatar'), perfil);
    document.getElementById('ajustes-quitar-foto').hidden = !perfil.foto;
  });

  cargarDeportes().then(pintarListaDeportes);

  Promise.all([DB.listar('sesiones'), DB.listar('frases')])
    .then(function (resultados) {
      const sesiones = resultados[0].length;
      const frases = resultados[1].length;
      document.getElementById('ajustes-resumen').textContent =
        sesiones + (sesiones === 1 ? ' sesión' : ' sesiones') + ' · ' +
        frases + (frases === 1 ? ' frase' : ' frases');
    })
    .catch(function (error) { console.warn('No se pudo contar lo guardado:', error); });
}

/** Deja marcada la opción que corresponde dentro de un grupo de radios. */
function marcarRadio(formulario, nombre, valor) {
  const radio = formulario.querySelector(
    'input[name="' + nombre + '"][value="' + valor + '"]'
  );
  if (radio) radio.checked = true;
}

/** Pinta la lista de deportes del perfil, cada uno con su botón de quitar. */
function pintarListaDeportes() {
  const lista = document.getElementById('ajustes-deportes');
  if (!lista) return;

  lista.innerHTML = '';

  deportesActuales.forEach(function (deporte) {
    const item = nodo('li', 'deporte-item');
    item.appendChild(nodo('span', null, deporte));

    // Nunca dejamos el perfil sin ningún deporte.
    if (deportesActuales.length > 1) {
      item.appendChild(botonIcono('borrar', 'Quitar ' + deporte, function () {
        guardarDeportes(deportesActuales.filter(function (d) {
          return d !== deporte;
        })).then(function () {
          avisar('Deporte quitado. Tus sesiones anteriores se conservan.');
        });
      }));
    }

    lista.appendChild(item);
  });
}

/** Guarda la lista nueva y repinta lo que depende de ella. */
function guardarDeportes(lista) {
  return DB.leerPerfil()
    .then(function (perfil) {
      return DB.guardarPerfil(Object.assign({}, perfil, { deportes: lista }));
    })
    .then(cargarDeportes)
    .then(pintarListaDeportes);
}

function activarAjustes() {
  const formulario = document.getElementById('form-ajustes');
  if (!formulario) return;

  // Guardar los cambios del perfil (sin tocar la foto)
  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    DB.leerPerfil().then(function (perfil) {
      // Los deportes no se guardan aquí: se agregan y se quitan
      // al momento, con sus propios botones.
      const modo = valorRadioTexto(formulario, 'modo') || 'auto';
      aplicarModo(modo);

      const actualizado = Object.assign({}, perfil, {
        nombre: formulario.nombre.value.trim(),
        fe: formulario.fe.checked,
        modo: modo
      });
      return DB.guardarPerfil(actualizado).then(function () {
        pintarAvatar(document.getElementById('ajustes-avatar'), actualizado);
        avisar('Perfil actualizado.');
      });
    });
  });

  // Agregar un deporte
  const campoNuevo = document.getElementById('ajustes-deporte-nuevo');

  function agregarDeporte() {
    const nombre = nombreBonito(campoNuevo.value.trim());
    if (!nombre) return;

    // Sin repetidos, sin importar mayúsculas.
    const repetido = deportesActuales.some(function (d) {
      return d.toLowerCase() === nombre.toLowerCase();
    });
    if (repetido) {
      avisar('Ese deporte ya está en tu lista.');
      return;
    }

    guardarDeportes(deportesActuales.concat([nombre]))
      .then(function () { return sembrarFrasesDe(nombre); })
      .then(function (cuantas) {
        campoNuevo.value = '';
        avisar(cuantas > 0
          ? 'Listo: te dejé ' + cuantas + ' frases de ' + nombre + '.'
          : 'Deporte agregado. Escribe tus frases en la pestaña Frases.');
      });
  }

  document.getElementById('ajustes-agregar-deporte')
    .addEventListener('click', agregarDeporte);

  // Enter dentro del campo agrega el deporte en vez de enviar el formulario.
  campoNuevo.addEventListener('keydown', function (evento) {
    if (evento.key !== 'Enter') return;
    evento.preventDefault();
    agregarDeporte();
  });

  // Cambiar la foto
  document.getElementById('ajustes-foto').addEventListener('change', function (evento) {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    prepararFoto(archivo)
      .then(function (blob) {
        return DB.leerPerfil().then(function (perfil) {
          const actualizado = Object.assign({}, perfil, { foto: blob });
          return DB.guardarPerfil(actualizado).then(function () {
            pintarAvatar(document.getElementById('ajustes-avatar'), actualizado);
            document.getElementById('ajustes-quitar-foto').hidden = false;
            avisar('Foto actualizada.');
          });
        });
      })
      .catch(function (error) {
        console.error(error);
        avisar('No se pudo usar esa imagen.');
      })
      .finally(function () { evento.target.value = ''; });
  });

  // Quitar la foto
  document.getElementById('ajustes-quitar-foto').addEventListener('click', function () {
    DB.leerPerfil().then(function (perfil) {
      const actualizado = Object.assign({}, perfil);
      delete actualizado.foto;
      return DB.guardarPerfil(actualizado).then(function () {
        pintarAvatar(document.getElementById('ajustes-avatar'), actualizado);
        document.getElementById('ajustes-quitar-foto').hidden = true;
        avisar('Foto eliminada.');
      });
    });
  });

  // Descargar una copia de todo (RF10)
  document.getElementById('ajustes-exportar').addEventListener('click', function () {
    DB.exportar()
      .then(function (paquete) {
        const texto = JSON.stringify(paquete, null, 2);
        const archivo = new Blob([texto], { type: 'application/json' });
        const url = URL.createObjectURL(archivo);

        // Un enlace invisible al que le damos clic: así el navegador
        // descarga el archivo sin salir de la app.
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = 'kairos-respaldo-' +
          new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);
        URL.revokeObjectURL(url);

        avisar('Copia descargada.');
      })
      .catch(function (error) {
        console.error(error);
        avisar('No se pudo crear la copia.');
      });
  });

  // Restaurar desde un archivo (RF10)
  document.getElementById('ajustes-importar').addEventListener('change', function (evento) {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = function () {
      let paquete;
      try {
        paquete = JSON.parse(lector.result);
      } catch (error) {
        avisar('Ese archivo no se puede leer.');
        return;
      }

      const zona = document.getElementById('ajustes-zona-importar');
      const cuantas = Array.isArray(paquete.sesiones) ? paquete.sesiones.length : 0;

      pedirConfirmacion(
        zona,
        'Se reemplazará todo lo que tienes ahora con ' + cuantas +
        (cuantas === 1 ? ' sesión' : ' sesiones') + ' del archivo.',
        function () {
          DB.importar(paquete)
            .then(function () {
              window.location.hash = '#/inicio';
              window.location.reload();
            })
            .catch(function (error) {
              zona.innerHTML = '';
              avisar(error.message);
            });
        },
        'Restaurar'
      );
    };

    lector.readAsText(archivo);
    evento.target.value = '';
  });

  // Borrar todo, con confirmación
  document.getElementById('ajustes-borrar').addEventListener('click', function () {
    const zona = document.getElementById('ajustes-zona-borrar');
    const conNube = NUBE.estado().conectado;
    const pregunta = conNube
      ? 'Se borrarán tus sesiones, tus frases y tu perfil de este teléfono. Tu respaldo en la nube se conserva.'
      : 'Se borrarán tus sesiones, tus frases y tu perfil.';

    pedirConfirmacion(zona, pregunta, function () {
      /*
         Primero se cierra la sesión de la nube y el borrado se hace en
         silencio. Si no, el espejo repetiría cada borrado en Firestore
         y también se perdería el respaldo, que es justo lo que protege.
      */
      NUBE.cerrarSesion()
        .catch(function () {})
        .then(function () { return DB.enSilencio(borrarTodo); })
        .then(function () {
        localStorage.removeItem(CLAVE_EN_CURSO);
        window.location.hash = '#/perfil';
        window.location.reload();
      });
    });
  });
}

/** Vacía los tres almacenes de la base. */
function borrarTodo() {
  function vaciar(almacen) {
    return DB.listar(almacen).then(function (registros) {
      return Promise.all(registros.map(function (registro) {
        return DB.eliminar(almacen, registro.id);
      }));
    });
  }
  return Promise.all([
    vaciar('sesiones'),
    vaciar('frases'),
    DB.eliminar('perfil', 'actual')
  ]);
}

AL_MOSTRAR.ajustes = pintarAjustes;

/* ============================================================
   3c. RESPALDO EN LA NUBE Y LECTURA CON IA
   ============================================================ */

/*
   Todo esto es opcional y se esconde si la app no tiene Firebase
   configurado. La lógica de Firebase vive en nube.js; aquí solo se
   decide qué se muestra y qué se le pregunta al usuario.
*/

function pintarNube(e) {
  const tarjeta = document.getElementById('nube-tarjeta');
  if (!tarjeta) return;

  tarjeta.hidden = !e.configurada;
  document.getElementById('nube-desconectado').hidden = e.conectado;
  document.getElementById('nube-conectado').hidden = !e.conectado;

  // El texto de privacidad dice la verdad según el caso.
  const privacidad = document.getElementById('ajustes-privacidad');
  if (privacidad) {
    privacidad.textContent = e.conectado
      ? 'Todo vive en este dispositivo, y tienes una copia en tu respaldo en la nube.'
      : 'Todo vive en este dispositivo. Nada se envía a ningún servidor.';
  }

  if (!e.conectado) return;

  document.getElementById('nube-correo-activo').textContent = e.correo;

  const partes = [];
  partes.push(e.ultimo
    ? 'Último respaldo: ' + formatearFecha(e.ultimo).toLowerCase() + ' a las ' +
      new Date(e.ultimo).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
    : 'Aún sin respaldar');
  if (e.pendientes > 0) {
    partes.push(e.pendientes + (e.pendientes === 1 ? ' cambio por subir' : ' cambios por subir'));
  } else if (e.ultimo) {
    partes.push('todo respaldado');
  }
  document.getElementById('nube-detalle').textContent = partes.join(' · ');
}

/** Pregunta con varias salidas, en el mismo estilo que pedirConfirmacion. */
function preguntar(zona, texto, opciones) {
  zona.innerHTML = '';
  const fila = nodo('div', 'confirmar confirmar--columna');
  fila.appendChild(nodo('span', null, texto));
  const botones = nodo('div', 'acciones-respaldo');
  opciones.forEach(function (op) {
    const b = nodo('button', 'btn btn--mini ' + (op.clase || 'btn--suave'), op.texto);
    b.type = 'button';
    b.addEventListener('click', function () { zona.innerHTML = ''; op.accion(); });
    botones.appendChild(b);
  });
  fila.appendChild(botones);
  zona.appendChild(fila);
}

/** Bloquea los botones de la tarjeta mientras se habla con la nube. */
function nubeOcupada(si) {
  document.querySelectorAll('#nube-tarjeta button').forEach(function (b) { b.disabled = si; });
  document.getElementById('nube-tarjeta').setAttribute('aria-busy', si ? 'true' : 'false');
}

function conNube(tarea, mensajeExito) {
  nubeOcupada(true);
  return tarea()
    .then(function (r) { if (mensajeExito) avisar(mensajeExito(r)); return r; })
    .catch(function (error) { console.warn(error); avisar(NUBE.mensajeDeError(error)); })
    .then(function (r) { nubeOcupada(false); pintarNube(NUBE.estado()); return r; });
}

/*
   Qué hacer al entrar con una cuenta:
   - Nube vacía: se sube todo lo del teléfono.
   - Teléfono sin sesiones y nube con datos: se ofrece traerlos (teléfono nuevo).
   - Datos en ambos lados: se pregunta cuál conservar. Mezclarlos en
     automático podría duplicar sesiones, así que lo decide el usuario.
*/
function decidirTrasEntrar() {
  const zona = document.getElementById('nube-zona-decision');

  return Promise.all([NUBE.contarNube(), DB.listar('sesiones')]).then(function (r) {
    const nube = r[0];
    const locales = r[1].length;
    const enNube = nube.sesiones + nube.frases + nube.perfil;

    if (enNube === 0) {
      return conNube(NUBE.subirTodo, function (n) {
        return 'Respaldo activado: ' + n + ' registros en la nube.';
      });
    }

    if (locales === 0) {
      preguntar(zona,
        'Tu nube tiene ' + nube.sesiones + (nube.sesiones === 1 ? ' sesión. ¿Traerla' : ' sesiones. ¿Traerlas') +
        ' a este teléfono?',
        [
          { texto: 'Restaurar', clase: 'btn--primario', accion: restaurarDesdeNube },
          { texto: 'Ahora no', accion: function () {} }
        ]);
      return;
    }

    preguntar(zona,
      'Tu nube tiene ' + nube.sesiones + ' sesiones y este teléfono ' + locales +
      '. ¿Cuál quieres conservar? La otra copia se reemplaza.',
      [
        { texto: 'Lo de la nube', accion: restaurarDesdeNube },
        { texto: 'Lo de este teléfono', accion: function () {
          conNube(NUBE.subirTodo, function () { return 'Listo: la nube ahora es igual a este teléfono.'; });
        } }
      ]);
  });
}

function restaurarDesdeNube() {
  conNube(NUBE.restaurar).then(function (resumen) {
    if (!resumen) return;
    avisar('Restauradas ' + resumen.sesiones + ' sesiones.');
    setTimeout(function () {
      window.location.hash = '#/inicio';
      window.location.reload();
    }, 900);
  });
}

/** Revisión sencilla del correo: algo@dominio.algo, sin espacios. */
function correoValido(correo) {
  const partes = correo.split('@');
  if (partes.length !== 2 || partes[0] === '' || /\s/.test(correo)) return false;
  const punto = partes[1].lastIndexOf('.');
  return punto > 0 && punto < partes[1].length - 1;
}

function activarNube() {
  const formulario = document.getElementById('form-nube');
  if (!formulario) return;

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    const accion = (evento.submitter && evento.submitter.dataset.accion) || 'entrar';
    const correo = document.getElementById('nube-correo').value.trim();
    const contrasena = document.getElementById('nube-contrasena').value;

    if (!correoValido(correo)) { avisar('Escribe un correo válido.'); return; }
    if (contrasena.length < 6) { avisar('La contraseña debe tener al menos 6 caracteres.'); return; }

    const tarea = accion === 'crear'
      ? function () { return NUBE.crearCuenta(correo, contrasena); }
      : function () { return NUBE.iniciarSesion(correo, contrasena); };

    conNube(tarea).then(function (resultado) {
      if (!resultado) return;
      document.getElementById('nube-contrasena').value = '';
      if (accion === 'crear') {
        return conNube(NUBE.subirTodo, function (n) { return 'Cuenta creada. Respaldo activado: ' + n + ' registros.'; });
      }
      return decidirTrasEntrar();
    }).catch(function (error) {
      // La sesión sí se inició, pero no se pudo leer la nube: hay que decirlo.
      console.warn(error);
      avisar(NUBE.mensajeDeError(error));
    });
  });

  document.getElementById('nube-olvide').addEventListener('click', function () {
    const correo = document.getElementById('nube-correo').value.trim();
    if (!correo) { avisar('Escribe tu correo arriba y vuelve a tocar aquí.'); return; }
    conNube(function () { return NUBE.recuperarContrasena(correo); },
      function () { return 'Te enviamos un correo para cambiar tu contraseña.'; });
  });

  document.getElementById('nube-respaldar').addEventListener('click', function () {
    conNube(NUBE.subirTodo, function (n) { return 'Respaldo completo: ' + n + ' registros.'; });
  });

  document.getElementById('nube-restaurar').addEventListener('click', function () {
    preguntar(document.getElementById('nube-zona-decision'),
      'Se reemplazará lo que hay en este teléfono con tu respaldo de la nube.',
      [
        { texto: 'Cancelar', accion: function () {} },
        { texto: 'Restaurar', clase: 'btn--primario', accion: restaurarDesdeNube }
      ]);
  });

  document.getElementById('nube-salir').addEventListener('click', function () {
    conNube(NUBE.cerrarSesion, function () {
      return 'Cerraste sesión. Tus datos siguen en este teléfono.';
    });
  });

  document.getElementById('nube-borrar').addEventListener('click', function () {
    const zona = document.getElementById('nube-zona-borrar');
    pedirConfirmacion(zona, 'Se borrará tu copia en la nube. Lo de este teléfono no se toca.', function () {
      conNube(NUBE.borrarNube, function (n) { return 'Respaldo borrado: ' + n + ' registros.'; });
    }, 'Borrar');
  });
}

/*
   Lectura de una sesión con Gemini. Antes de enviar nada se le dice al
   usuario exactamente qué viaja a Google y qué no. La lectura se guarda
   en la sesión, así que no se vuelve a pedir ni a gastar.
*/
function pedirLectura(id, zona) {
  pedirConfirmacion(zona,
    'Se enviará a Gemini, la IA de Google: tu deporte, tus números del check-in, tu rendimiento y lo que escribiste. No se envía tu nombre ni tu foto. Protegido por reCAPTCHA de Google.',
    function () {
      zona.innerHTML = '';
      zona.appendChild(nodo('p', 'texto-apagado texto-chico', 'Leyendo tu sesión…'));

      Promise.all([DB.obtener('sesiones', id), DB.leerPerfil()])
        .then(function (r) {
          const sesion = r[0];
          const conFe = !r[1] || r[1].fe !== false;
          return NUBE.leerSesion(sesion, conFe).then(function (lectura) {
            sesion.lectura = lectura;
            return DB.actualizar('sesiones', sesion);
          });
        })
        .then(function () { pintarHistorial(); })
        .catch(function (error) {
          console.warn(error);
          avisar(navigator.onLine
            ? 'No se pudo obtener la lectura. Intenta más tarde.'
            : 'Necesitas internet para pedir la lectura.');
          pintarHistorial();
        });
    }, 'Enviar', 'btn--primario');
}

/* ============================================================
   4. CHECK-IN PREVIO — CREATE de una sesión
   ============================================================ */

// Guardamos el id de la sesión que está en curso, para completarla
// después en la pantalla de reflexión.
const CLAVE_EN_CURSO = 'kairos.sesionEnCurso';

function activarCheckin() {
  const formulario = document.getElementById('form-checkin');
  if (!formulario) return;

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const selectDeporte = document.getElementById('checkin-deporte');

    buscarPendiente().then(function (pendiente) {
      if (pendiente) {
        avisar('Primero cierra tu sesión pendiente.');
        prepararCheckin();
        return;
      }
      guardarCheckin(formulario, selectDeporte);
    });
  });
}

function guardarCheckin(formulario, selectDeporte) {
    const sesion = {
      fecha: new Date().toISOString(),
      tipo: 'Competencia',
      deporte: (selectDeporte && selectDeporte.value) || deportePrincipal(),
      ansiedad: valorRadio(formulario, 'ansiedad'),
      energia: valorRadio(formulario, 'energia'),
      confianza: valorRadio(formulario, 'confianza'),
      sueno: Number.parseFloat(document.getElementById('checkin-sueno').textContent),
      completa: false
    };

    DB.crear('sesiones', sesion)
      .then(function (id) {
        localStorage.setItem(CLAVE_EN_CURSO, id);
        irA('rutina');
      })
      .catch(function (error) {
        console.error(error);
        avisar('No se pudo guardar tu check-in.');
      });
}

/** Al entrar al check-in preparamos el selector de deporte. */
/** La sesión más reciente que sigue sin reflexión, o undefined. */
function buscarPendiente() {
  return DB.listarSesiones().then(function (sesiones) {
    return sesiones.filter(function (s) { return !s.completa; })[0];
  });
}

/*
   El objetivo de la app es el ciclo completo: check-in, competir,
   reflexión. Si se pudiera empezar otro check-in con uno abierto,
   quedarían sesiones a medias y las gráficas compararían cosas que
   no se pueden comparar. Por eso, con una pendiente, el check-in se
   bloquea y ofrece dos salidas: cerrarla o descartarla si al final
   no hubo competencia.
*/
function prepararCheckin() {
  cargarDeportes().then(function () {
    const campo = document.getElementById('checkin-campo-deporte');
    const select = document.getElementById('checkin-deporte');
    if (campo && select) {
      llenarSelectDeportes(select);
      campo.hidden = !variosDeportes();
    }
    return buscarPendiente();
  }).then(function (pendiente) {
    const bloqueado = !!pendiente;
    document.getElementById('checkin-bloqueo').hidden = !bloqueado;
    document.getElementById('checkin-intro').hidden = bloqueado;
    document.getElementById('form-checkin').hidden = bloqueado;
    if (!bloqueado) return;

    const partes = ['Check-in de ' + formatearFecha(pendiente.fecha).toLowerCase()];
    if (pendiente.deporte && variosDeportes()) partes.push(pendiente.deporte);
    document.getElementById('checkin-bloqueo-detalle').textContent = partes.join(' · ');

    // La reflexión debe cerrar justo esta.
    localStorage.setItem(CLAVE_EN_CURSO, pendiente.id);
    document.getElementById('checkin-descartar').dataset.id = pendiente.id;
  });
}

/** "No llegué a competir": borra la sesión pendiente, con confirmación. */
function activarDescartar() {
  const zona = document.getElementById('checkin-zona-descartar');
  if (!zona) return;

  zona.addEventListener('click', function (evento) {
    const boton = evento.target.closest('#checkin-descartar');
    if (!boton) return;

    const id = Number(boton.dataset.id);
    pedirConfirmacion(zona, '¿Borrar ese check-in? No se puede deshacer.', function () {
      DB.eliminar('sesiones', id).then(function () {
        localStorage.removeItem(CLAVE_EN_CURSO);
        restaurarBotonDescartar();
        avisar('Check-in descartado.');
        prepararCheckin();
      });
    }, 'Borrar');
  });
}

/** pedirConfirmacion reemplaza el contenido; al terminar lo regresamos. */
function restaurarBotonDescartar() {
  const zona = document.getElementById('checkin-zona-descartar');
  zona.innerHTML = '';
  const boton = nodo('button', 'btn btn--suave', 'No llegué a competir: descartarla');
  boton.type = 'button';
  boton.id = 'checkin-descartar';
  zona.appendChild(boton);
}

AL_MOSTRAR.checkin = prepararCheckin;

/* ============================================================
   5. REFLEXIÓN — completa la sesión (UPDATE) o crea una nueva
   ============================================================ */

let sesionEditando = null; // id cuando venimos a editar desde el historial

function activarReflexion() {
  const formulario = document.getElementById('form-reflexion');
  if (!formulario) return;

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const datos = {
      bien: formulario.bien.value.trim(),
      mejorar: formulario.mejorar.value.trim(),
      animo: valorRadio(formulario, 'animo'),
      rendimiento: Number(formulario.rendimiento.value),
      metrica: formulario.metrica.value.trim(),
      completa: true
    };

    // Sin nada escrito no se guarda: así no quedan registros en blanco.
    if (!datos.bien && !datos.mejorar) {
      avisar('Escribe al menos qué salió bien o qué mejorar.');
      document.getElementById('reflexion-bien').focus();
      return;
    }

    // ¿Qué sesión estamos guardando?
    // a) una que estamos editando desde el historial
    // b) la del check-in, resuelta al entrar a la pantalla
    const id = sesionEditando || sesionDeReflexion;
    if (!id) {
      reflexionDisponible(false);
      return;
    }

    const guardado = DB.obtener('sesiones', id).then(function (sesion) {
      if (!sesion) throw new Error('La sesión ya no existe.');
      return DB.actualizar('sesiones', Object.assign(sesion, datos));
    });

    guardado
      .then(function () {
        localStorage.removeItem(CLAVE_EN_CURSO);
        avisar(sesionEditando ? 'Sesión actualizada.' : 'Sesión guardada.');
        sesionEditando = null;
        sesionDeReflexion = null;
        irA('historial');
      })
      .catch(function (error) {
        console.error(error);
        avisar('No se pudo guardar la sesión.');
      });
  });
}

/** Deja el formulario de reflexión como nuevo. */
function limpiarReflexion() {
  const formulario = document.getElementById('form-reflexion');
  if (!formulario) return;
  formulario.reset();
  document.getElementById('reflexion-valor').textContent =
    document.getElementById('reflexion-rendimiento').value;
  document.getElementById('reflexion-titulo').textContent = 'Después de competir';
  document.getElementById('reflexion-guardar').textContent = 'Guardar sesión';

  const aviso = document.getElementById('reflexion-contexto');
  if (aviso) aviso.hidden = true;
}

/** Trae una sesión del historial al formulario para editarla. */
function editarSesion(id) {
  DB.obtener('sesiones', id).then(function (sesion) {
    if (!sesion) return;

    const formulario = document.getElementById('form-reflexion');
    formulario.bien.value = sesion.bien || '';
    formulario.mejorar.value = sesion.mejorar || '';
    formulario.metrica.value = sesion.metrica || '';
    formulario.rendimiento.value = sesion.rendimiento || 7;
    document.getElementById('reflexion-valor').textContent = formulario.rendimiento.value;
    marcarRadio(formulario, 'animo', sesion.animo || 3);

    document.getElementById('reflexion-titulo').textContent = 'Editar sesión';
    document.getElementById('reflexion-guardar').textContent = 'Guardar cambios';

    sesionEditando = id;
    irA('reflexion');
  });
}

/*
   A qué sesión pertenece la reflexión que se está escribiendo.
   Se resuelve al entrar a la pantalla y no al guardar, porque si no,
   entrar dos veces a reflexionar creaba dos sesiones distintas de una
   misma competencia y quedaban registros duplicados o a medias.
*/
let sesionDeReflexion = null;

/** Muestra el formulario o el aviso de "no hay competencia abierta". */
function reflexionDisponible(si) {
  document.getElementById('form-reflexion').hidden = !si;
  document.getElementById('reflexion-titulo').hidden = !si;
  document.getElementById('reflexion-sin-sesion').hidden = si;
}

AL_MOSTRAR.reflexion = function () {
  if (sesionEditando) {          // venimos del historial, ya está cargada
    reflexionDisponible(true);
    return;
  }

  limpiarReflexion();
  sesionDeReflexion = null;

  // Mientras se busca la sesión, no se enseña nada: así no parpadea
  // un formulario que quizá no se pueda usar.
  document.getElementById('form-reflexion').hidden = true;
  document.getElementById('reflexion-sin-sesion').hidden = true;

  /*
     Orden de búsqueda:
     1. La sesión marcada como en curso (vienes del check-in de hoy).
     2. Si no hay, la más reciente que siga sin reflexión.
     3. Si tampoco, es una competencia que nunca pasó por el check-in
        y se creará una sesión nueva al guardar.
  */
  const enCurso = localStorage.getItem(CLAVE_EN_CURSO);
  const buscar = enCurso
    ? DB.obtener('sesiones', Number(enCurso))
    : DB.listarSesiones().then(function (sesiones) {
        return sesiones.filter(function (s) { return !s.completa; })[0];
      });

  buscar.then(function (sesion) {
    /*
       Solo se reflexiona sobre una competencia que empezó con check-in.
       Antes se podía reflexionar sin él, y cada toque al botón creaba
       un registro suelto: sin ansiedad, sin confianza, sin sueño. Esos
       registros no se pueden comparar con nada y ensuciaban las gráficas.
    */
    if (!sesion || sesion.completa) {
      localStorage.removeItem(CLAVE_EN_CURSO);
      reflexionDisponible(false);
      return;
    }

    reflexionDisponible(true);
    sesionDeReflexion = sesion.id;
    localStorage.setItem(CLAVE_EN_CURSO, sesion.id);

    const aviso = document.getElementById('reflexion-contexto');
    if (aviso) {
      const partes = ['Cerrando tu check-in de ' + formatearFecha(sesion.fecha).toLowerCase()];
      if (sesion.deporte && variosDeportes()) partes.push(sesion.deporte);
      aviso.textContent = partes.join(' · ');
      aviso.hidden = false;
    }
  });
};

/* ============================================================
   6. HISTORIAL — READ, UPDATE y DELETE de sesiones
   ============================================================ */

function pintarHistorial() {
  const lista = document.getElementById('lista-sesiones');
  const vacio = document.getElementById('historial-vacio');
  const conteo = document.getElementById('historial-conteo');
  if (!lista) return;

  DB.listarSesiones().then(function (sesiones) {
    lista.innerHTML = '';
    vacio.hidden = sesiones.length > 0;
    conteo.textContent = sesiones.length === 1
      ? '1 sesión'
      : sesiones.length + ' sesiones';

    sesiones.forEach(function (sesion) {
      lista.appendChild(tarjetaSesion(sesion));
    });
  });
}

function tarjetaSesion(sesion) {
  const item = nodo('li', 'tarjeta registro');

  // Cabecera: fecha, tipo y rendimiento
  const cabecera = nodo('div', 'registro__cabecera');
  cabecera.appendChild(
    nodo('span', 'registro__titulo', formatearFecha(sesion.fecha) + ' · ' + sesion.tipo)
  );
  if (sesion.completa && sesion.rendimiento) {
    cabecera.appendChild(nodo('span', 'puntaje', sesion.rendimiento + '/10'));
  } else {
    cabecera.appendChild(nodo('span', 'texto-apagado texto-chico', 'Sin reflexión'));
  }
  item.appendChild(cabecera);

  // Nota de la reflexión
  if (sesion.bien) {
    item.appendChild(nodo('p', 'registro__nota', sesion.bien));
  }

  // Lectura de la sesión con IA (opcional)
  if (sesion.lectura && sesion.lectura.texto) {
    const caja = nodo('div', 'lectura');
    caja.appendChild(nodo('span', 'etiqueta', 'Lectura de Kairós · IA'));
    caja.appendChild(nodo('p', 'lectura__texto', sesion.lectura.texto));
    caja.appendChild(nodo('span', 'texto-apagado texto-chico', 'Generada con Gemini. Es una sugerencia, no un diagnóstico.'));
    item.appendChild(caja);
  } else if (sesion.completa && NUBE.iaDisponible()) {
    const zona = nodo('div', 'lectura-zona');
    zona.setAttribute('aria-live', 'polite');
    const boton = nodo('button', 'btn btn--suave btn--mini', 'Pedir una lectura con IA');
    boton.type = 'button';
    boton.addEventListener('click', function () { pedirLectura(sesion.id, zona); });
    zona.appendChild(boton);
    item.appendChild(zona);
  }

  // Etiquetas y acciones
  const pie = nodo('div', 'chips');
  const insignia = insigniaDeporte(sesion.deporte);
  if (insignia) pie.appendChild(insignia);
  if (sesion.confianza) pie.appendChild(nodo('span', 'chip', 'Confianza ' + sesion.confianza));
  if (sesion.ansiedad) pie.appendChild(nodo('span', 'chip', 'Ansiedad ' + sesion.ansiedad));

  const acciones = nodo('div', 'acciones');
  acciones.appendChild(botonIcono('editar', 'Editar esta sesión', function () {
    editarSesion(sesion.id);
  }));
  acciones.appendChild(botonIcono('borrar', 'Eliminar esta sesión', function () {
    pedirConfirmacion(item, '¿Eliminar esta sesión?', function () {
      DB.eliminar('sesiones', sesion.id).then(function () {
        avisar('Sesión eliminada.');
        pintarHistorial();
      });
    });
  }));
  pie.appendChild(acciones);
  item.appendChild(pie);

  return item;
}

/**
 * Sustituye el contenido de una tarjeta por una pregunta de confirmación.
 * Así evitamos las ventanas del navegador, que se ven feas y bloquean.
 */
function pedirConfirmacion(contenedor, pregunta, alConfirmar, textoBoton, claseBoton) {
  /*
     Guardamos los nodos originales, no su HTML como texto. Antes se
     hacía con innerHTML y, al cancelar, los botones se reconstruían
     desde texto: se veían iguales pero ya no tenían sus eventos, así
     que dejaban de responder. Moviendo los nodos a un fragmento y
     regresándolos, cada botón conserva lo que hace.
  */
  const original = document.createDocumentFragment();
  while (contenedor.firstChild) original.appendChild(contenedor.firstChild);

  const fila = nodo('div', 'confirmar');
  fila.appendChild(nodo('span', null, pregunta));

  const cancelar = nodo('button', 'btn btn--mini btn--suave', 'Cancelar');
  cancelar.type = 'button';
  cancelar.addEventListener('click', function () {
    contenedor.innerHTML = '';
    contenedor.appendChild(original);
  });

  const eliminar = nodo('button', 'btn btn--mini ' + (claseBoton || 'btn--peligro'), textoBoton || 'Eliminar');
  eliminar.type = 'button';
  eliminar.addEventListener('click', alConfirmar);

  fila.appendChild(cancelar);
  fila.appendChild(eliminar);
  contenedor.appendChild(fila);
}

AL_MOSTRAR.historial = pintarHistorial;

/* ============================================================
   7. FRASES DE ENFOQUE — el CRUD completo
   ============================================================ */

function activarFrases() {
  const formulario = document.getElementById('form-frase');
  if (!formulario) return;

  const select = document.getElementById('frase-deporte');
  if (select) {
    select.addEventListener('change', function () {
      filtroFrases = select.value;
      pintarFrases();
    });
  }

  // CREATE
  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    const texto = formulario.texto.value.trim();
    if (!texto) return;

    DB.crear('frases', {
      texto: texto,
      // Se guarda en el deporte que se está viendo; vacío es "para todos".
      deporte: filtroFrases,
      creada: new Date().toISOString(),
      favorita: false
    }).then(function () {
      formulario.reset();
      avisar('Frase agregada.');
      pintarFrases();
    });
  });
}

// READ
/*
   El selector de arriba es un filtro: por defecto se ven solo las
   frases "Para todos", y al elegir un deporte se ven solo las de ese
   deporte. Las frases nuevas se guardan en lo que se está viendo, así
   que el selector también decide a qué deporte pertenecen.

   Cada vez que se entra a la pantalla vuelve a "Para todos".
*/
let filtroFrases = '';

/** ¿Esta frase cuenta como "para todos"? También las de un deporte que ya se quitó. */
function esGeneral(frase) {
  return !frase.deporte || deportesActuales.indexOf(frase.deporte) === -1;
}

function pintarFrases() {
  const lista = document.getElementById('lista-frases');
  const vacio = document.getElementById('frases-vacio');
  if (!lista) return;

  cargarDeportes().then(function () {
    const campo = document.getElementById('frases-campo-deporte');
    const select = document.getElementById('frase-deporte');
    if (campo && select) {
      llenarSelectDeportes(select, 'Para todos');
      if (filtroFrases && deportesActuales.indexOf(filtroFrases) === -1) filtroFrases = '';
      select.value = filtroFrases;
      campo.hidden = deportesActuales.length === 0;
    }

    const entrada = document.getElementById('frase-nueva');
    if (entrada) {
      entrada.placeholder = filtroFrases
        ? 'Nueva frase para ' + filtroFrases
        : 'Nueva frase para todos tus deportes';
    }

    return DB.listar('frases');
  }).then(function (frases) {
    const visibles = frases.filter(function (frase) {
      return filtroFrases ? frase.deporte === filtroFrases : esGeneral(frase);
    });

    lista.innerHTML = '';
    visibles.forEach(function (frase) {
      lista.appendChild(tarjetaFrase(frase, false));
    });

    // Un deporte sin frases muestra la invitación; "Para todos" vacío, el aviso de siempre.
    vacio.hidden = visibles.length > 0 || !!filtroFrases;
    pintarInvitacion(visibles);
  });
}

/*
   La app trae frases hechas para los deportes más comunes, pero no
   para todos. Cuando un deporte se queda sin ninguna, en vez de
   dejar el hueco callado se lo decimos al usuario y lo invitamos a
   escribir las suyas, que para esto funcionan mejor.
*/
function pintarInvitacion(visibles) {
  const caja = document.getElementById('frases-invitacion');
  if (!caja) return;

  const mostrar = !!filtroFrases && visibles.length === 0;
  caja.hidden = !mostrar;
  if (!mostrar) return;

  document.getElementById('frases-invitacion-texto').textContent =
    'Todavía no tienes frases para ' + filtroFrases + '.';
}

function tarjetaFrase(frase, conInsignia) {
  const item = nodo('li', 'tarjeta frase-item');

  const texto = nodo('div', 'frase-item__cuerpo');
  texto.appendChild(nodo('p', 'frase-item__texto', frase.texto));

  // Bajo un encabezado de grupo la etiqueta sobraría: el encabezado
  // ya dice de qué deporte son todas las tarjetas que vienen abajo.
  if (conInsignia !== false) {
    const insignia = insigniaDeporte(frase.deporte);
    if (insignia) texto.appendChild(insignia);
  }

  item.appendChild(texto);

  item.appendChild(botonIcono('editar', 'Editar esta frase', function () {
    editarFraseEnLinea(item, frase);
  }));

  item.appendChild(botonIcono('borrar', 'Eliminar esta frase', function () {
    pedirConfirmacion(item, '¿Eliminar esta frase?', function () {
      // DELETE
      DB.eliminar('frases', frase.id).then(function () {
        avisar('Frase eliminada.');
        pintarFrases();
      });
    });
  }));

  return item;
}

// UPDATE — la tarjeta se convierte en un campo de edición
function editarFraseEnLinea(item, frase) {
  item.innerHTML = '';

  const editor = nodo('div', 'editor');
  const campo = nodo('input', 'input');
  campo.type = 'text';
  campo.value = frase.texto;
  campo.setAttribute('aria-label', 'Texto de la frase');

  const guardar = nodo('button', 'btn btn--mini btn--primario', 'Guardar');
  guardar.type = 'button';

  const cancelar = nodo('button', 'btn btn--mini btn--suave', 'Cancelar');
  cancelar.type = 'button';
  cancelar.addEventListener('click', pintarFrases);

  guardar.addEventListener('click', function () {
    const texto = campo.value.trim();
    if (!texto) return;
    DB.actualizar('frases', Object.assign({}, frase, { texto: texto }))
      .then(function () {
        avisar('Frase actualizada.');
        pintarFrases();
      });
  });

  // Enter guarda, Escape cancela.
  campo.addEventListener('keydown', function (evento) {
    if (evento.key === 'Enter') { evento.preventDefault(); guardar.click(); }
    if (evento.key === 'Escape') { evento.preventDefault(); pintarFrases(); }
  });

  editor.appendChild(campo);
  editor.appendChild(cancelar);
  editor.appendChild(guardar);
  item.appendChild(editor);
  campo.focus();
  campo.select();
}

AL_MOSTRAR.frases = function () {
  filtroFrases = '';
  pintarFrases();
};

/* ============================================================
   8. RUTINA — muestra una frase guardada al azar
   ============================================================ */

function pintarRutina() {
  const destino = document.getElementById('rutina-frase');
  if (!destino) return;

  const idEnCurso = localStorage.getItem(CLAVE_EN_CURSO);

  Promise.all([
    DB.listar('frases'),
    idEnCurso ? DB.obtener('sesiones', Number(idEnCurso)) : Promise.resolve(null)
  ]).then(function (partes) {
    const frases = partes[0];
    const sesion = partes[1];
    const deporte = sesion && sesion.deporte;

    // Se eligen entre las frases de hoy: las del deporte de esta
    // sesión más las que escribiste para todos.
    let candidatas = frases;
    if (deporte) {
      const propias = frases.filter(function (frase) {
        return !frase.deporte || frase.deporte === deporte;
      });
      if (propias.length > 0) candidatas = propias;
    }

    if (candidatas.length === 0) {
      destino.textContent = 'Agrega tus frases en la pestaña Frases.';
      return;
    }

    const alAzar = candidatas[Math.floor(Math.random() * candidatas.length)];
    destino.textContent = alAzar.texto;
  }).catch(function (error) {
    console.warn('No se pudo leer la frase:', error);
  });

  pintarBloqueFe();
  detenerRutina();   // siempre se entra con la rutina en reposo
}

/*
   El módulo de fe es opcional y hasta ahora el interruptor no hacía
   nada: la oración salía estuviera encendido o apagado. Aquí se
   respeta de verdad, que es lo que pide el RF05 y lo que pidieron las
   cuatro personas de la encuesta que aceptaron el módulo "solo si es
   opcional".
*/
function pintarBloqueFe() {
  const bloque = document.getElementById('bloque-fe');
  if (!bloque) return;

  DB.leerPerfil().then(function (perfil) {
    const activo = !perfil || perfil.fe !== false;
    bloque.hidden = !activo;
    if (!activo) return;

    const versiculo = CATALOGO.versiculoDelDia();
    document.getElementById('rutina-versiculo').textContent = versiculo.texto;
    document.getElementById('rutina-versiculo-cita').textContent = versiculo.cita;
  });
}

AL_MOSTRAR.rutina = pintarRutina;

/* ---------- La respiración guiada (RF03) ---------- */

// Inhalar 4, sostener 4, exhalar 6: la exhalación más larga que la
// inhalación es lo que baja el pulso. Cuatro ciclos, poco menos de un
// minuto, que es lo que cabe en los momentos previos a competir.
const CICLO = [
  { nombre: 'Inhala',  segundos: 4, escala: 1    },
  { nombre: 'Sostén',  segundos: 4, escala: 1    },
  { nombre: 'Exhala',  segundos: 6, escala: 0.78 }
];
const CICLOS_TOTALES = 4;

let respiracionReloj = null;
let oracionReloj = null;

function detenerRespiracion() {
  clearInterval(respiracionReloj);
  respiracionReloj = null;

  const circulo = document.getElementById('respiracion-boton');
  const fase = document.getElementById('respiracion-fase');
  const cuenta = document.getElementById('respiracion-cuenta');
  const ciclos = document.getElementById('respiracion-ciclos');
  if (!circulo) return;

  circulo.style.transitionDuration = '0.6s';
  circulo.style.transform = 'scale(0.9)';
  circulo.setAttribute('aria-label', 'Comenzar la respiración guiada');
  fase.textContent = 'Respira';
  cuenta.textContent = 'Toca para empezar';
  ciclos.textContent = '';
}

function iniciarRespiracion() {
  const circulo = document.getElementById('respiracion-boton');
  const fase = document.getElementById('respiracion-fase');
  const cuenta = document.getElementById('respiracion-cuenta');
  const ciclos = document.getElementById('respiracion-ciclos');
  if (!circulo) return;

  let paso = 0;        // en qué parte del ciclo vamos
  let restante = 0;    // segundos que le quedan a esta parte
  let vuelta = 0;      // ciclos completados

  circulo.setAttribute('aria-label', 'Detener la respiración guiada');

  function comenzarPaso() {
    const actual = CICLO[paso];
    restante = actual.segundos;

    fase.textContent = actual.nombre;
    cuenta.textContent = restante + ' segundos';
    ciclos.textContent = 'Ciclo ' + (vuelta + 1) + ' de ' + CICLOS_TOTALES;

    // El círculo crece al inhalar y se encoge al exhalar, al mismo
    // ritmo que la cuenta: el cuerpo sigue la figura sin pensarlo.
    circulo.style.transitionDuration = actual.segundos + 's';
    circulo.style.transform = 'scale(' + actual.escala + ')';
  }

  function tic() {
    restante--;

    if (restante > 0) {
      cuenta.textContent = restante + (restante === 1 ? ' segundo' : ' segundos');
      return;
    }

    paso++;
    if (paso >= CICLO.length) {
      paso = 0;
      vuelta++;
    }

    if (vuelta >= CICLOS_TOTALES) {
      clearInterval(respiracionReloj);
      respiracionReloj = null;
      circulo.style.transitionDuration = '1s';
      circulo.style.transform = 'scale(0.9)';
      circulo.setAttribute('aria-label', 'Comenzar la respiración guiada');
      fase.textContent = 'Listo';
      cuenta.textContent = 'Ya estás aquí';
      ciclos.textContent = 'Respiración completa';
      return;
    }

    comenzarPaso();
  }

  comenzarPaso();
  respiracionReloj = setInterval(tic, 1000);
}

/* ---------- El momento de oración ---------- */


function detenerOracion() {
  clearInterval(oracionReloj);
  oracionReloj = null;

  const boton = document.getElementById('oracion-boton');
  const sub = document.getElementById('oracion-sub');
  const pasos = document.getElementById('oracion-pasos');
  if (!boton) return;

  boton.textContent = 'Iniciar';
  sub.textContent = 'Tres pasos · 45 segundos';
  if (pasos) pasos.hidden = true;
}

/*
   La oración guiada. Antes era un cronómetro en blanco de 30 segundos,
   que no le sirve a quien no sabe por dónde empezar. Ahora son tres
   pasos —agradecer, soltar el resultado, pedir— y cada uno aparece en
   pantalla con su indicación.

   Importante: no son oraciones para repetir, sino indicaciones para que
   cada quien ore con sus propias palabras.
*/
function iniciarOracion() {
  const boton = document.getElementById('oracion-boton');
  const sub = document.getElementById('oracion-sub');
  const pasos = document.getElementById('oracion-pasos');
  const nombre = document.getElementById('oracion-paso-nombre');
  const texto = document.getElementById('oracion-paso-texto');
  if (!boton) return;

  const GUIA = CATALOGO.pasosOracion;
  let paso = 0;
  let restante = 0;

  boton.textContent = 'Detener';
  if (pasos) {
    pasos.hidden = false;
    // El texto de cada paso queda abajo de la pantalla; lo traemos a la
    // vista para que nadie tenga que desplazarse mientras ora.
    const sinMovimiento = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pasos.closest('.oracion').scrollIntoView({
      behavior: sinMovimiento ? 'auto' : 'smooth', block: 'center'
    });
  }

  function comenzarPaso() {
    const actual = GUIA[paso];
    restante = actual.segundos;
    nombre.textContent = actual.nombre;
    texto.textContent = actual.texto;
    sub.textContent = 'Paso ' + (paso + 1) + ' de ' + GUIA.length + ' · ' + restante + ' segundos';
  }

  function tic() {
    restante--;

    if (restante > 0) {
      sub.textContent = 'Paso ' + (paso + 1) + ' de ' + GUIA.length + ' · ' +
                        restante + (restante === 1 ? ' segundo' : ' segundos');
      return;
    }

    paso++;

    if (paso >= GUIA.length) {
      clearInterval(oracionReloj);
      oracionReloj = null;
      boton.textContent = 'Iniciar';
      sub.textContent = CATALOGO.cierreOracion.sub;
      nombre.textContent = CATALOGO.cierreOracion.nombre;
      texto.textContent = CATALOGO.cierreOracion.texto;
      return;
    }

    comenzarPaso();
  }

  comenzarPaso();
  oracionReloj = setInterval(tic, 1000);
}

/** Deja la pantalla de rutina en reposo (al entrar y al salir). */
function detenerRutina() {
  detenerRespiracion();
  detenerOracion();
}

function activarRutina() {
  const circulo = document.getElementById('respiracion-boton');
  const oracion = document.getElementById('oracion-boton');

  if (circulo) {
    circulo.addEventListener('click', function () {
      if (respiracionReloj) {
        detenerRespiracion();
      } else {
        iniciarRespiracion();
      }
    });
  }

  if (oracion) {
    oracion.addEventListener('click', function () {
      if (oracionReloj) {
        detenerOracion();
      } else {
        iniciarOracion();
      }
    });
  }
}

/* ============================================================
   9. INICIO — saludo y resumen de la semana
   ============================================================ */

function pintarInicio() {
  pintarFecha();

  DB.leerPerfil().then(function (perfil) {
    const saludo = document.getElementById('inicio-saludo');
    if (perfil && perfil.nombre) {
      saludo.textContent = 'Hola de nuevo, ' + perfil.nombre;
    }
    pintarAvatar(document.getElementById('inicio-avatar'), perfil);
    pintarTarjetaDelDia(perfil);
  });

  DB.listarSesiones().then(function (sesiones) {
    pintarPendiente(sesiones);

    const hace7dias = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const semana = sesiones.filter(function (s) {
      return new Date(s.fecha).getTime() >= hace7dias;
    });

    const confianza = promedio(semana.map(function (s) { return s.confianza; }));
    const ansiedad = promedio(semana.map(function (s) { return s.ansiedad; }));

    document.getElementById('stat-sesiones').textContent = semana.length;
    pintarLectura('confianza', confianza, ESCALA_CONFIANZA);
    pintarLectura('ansiedad', ansiedad, ESCALA_ANSIEDAD);
  });
}

/** Fecha de hoy: "Lunes 14 de diciembre". */
function pintarFecha() {
  const destino = document.getElementById('inicio-fecha');
  if (!destino) return;
  const texto = new Date().toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
  destino.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
}

/*
   El check-in y la reflexión ocurren en momentos distintos del día, así
   que tienen que ser dos pasos. El problema es acordarse del segundo:
   si el usuario no vuelve, la sesión queda incompleta para siempre.

   Por eso Inicio no ofrece siempre lo mismo. Cuando hay un check-in sin
   cerrar, lo primero que se ve es ese pendiente, con su fecha y su
   deporte, y el botón genérico de reflexionar se esconde para que haya
   un solo camino evidente.

   Las sesiones pendientes se buscan en la base, no en localStorage: así
   siguen apareciendo aunque el usuario haya restaurado un respaldo o
   limpiado el navegador.
*/
/*
   La tarjeta de arriba del Inicio estaba escrita a mano en el HTML:
   siempre el mismo versículo, aunque el usuario tuviera apagado el
   módulo de fe. Ahora depende de él: con fe activa muestra el
   versículo del día; sin ella, una de sus propias frases de enfoque.
*/
function pintarTarjetaDelDia(perfil) {
  const etiqueta = document.getElementById('inicio-etiqueta-dia');
  const frase = document.getElementById('inicio-frase-dia');
  const cita = document.getElementById('inicio-cita-dia');
  if (!frase) return;

  if (!perfil || perfil.fe !== false) {
    const versiculo = CATALOGO.versiculoDelDia();
    etiqueta.textContent = 'Versículo del día';
    frase.textContent = versiculo.texto;
    cita.textContent = versiculo.cita;
    cita.hidden = false;
    return;
  }

  etiqueta.textContent = 'Frase del día';
  cita.hidden = true;

  DB.listar('frases').then(function (frases) {
    if (frases.length === 0) return;
    // Una por día, igual que el versículo: estable durante la jornada.
    const dia = Math.floor(Date.now() / 86400000);
    frase.textContent = frases[dia % frases.length].texto;
  });
}

/*
   "Confianza 3.8" no le dice nada a nadie. En la encuesta la escala de
   1 a 5 sirve para capturar, pero en el resumen lo que el usuario
   quiere saber es si va bien o va mal. Así que el número pasa a letra
   chica y arriba va la lectura en palabras.

   Los cortes son a medio punto: con 5 niveles sobre una escala de 5,
   cada palabra cubre un punto completo y el promedio cae donde debe.
*/
const ESCALA_CONFIANZA = [
  { hasta: 1.5, palabra: 'Muy baja' },
  { hasta: 2.5, palabra: 'Baja' },
  { hasta: 3.5, palabra: 'Regular' },
  { hasta: 4.5, palabra: 'Buena' },
  { hasta: Infinity, palabra: 'Muy buena' }
];

const ESCALA_ANSIEDAD = [
  { hasta: 1.5, palabra: 'Muy baja' },
  { hasta: 2.5, palabra: 'Baja' },
  { hasta: 3.5, palabra: 'Media' },
  { hasta: 4.5, palabra: 'Alta' },
  { hasta: Infinity, palabra: 'Muy alta' }
];

function enPalabras(valor, escala) {
  for (let i = 0; i < escala.length; i++) {
    if (valor < escala[i].hasta) return escala[i].palabra;
  }
  return escala[escala.length - 1].palabra;
}

function pintarLectura(cual, valor, escala) {
  const lectura = document.getElementById('stat-' + cual);
  const dato = document.getElementById('stat-' + cual + '-dato');
  if (!lectura) return;

  if (valor === null) {
    lectura.textContent = 'Sin datos';
    if (dato) dato.textContent = '';
    return;
  }

  lectura.textContent = enPalabras(valor, escala);
  if (dato) dato.textContent = valor + ' de 5';
}

function pintarPendiente(sesiones) {
  const tarjeta = document.getElementById('inicio-pendiente');
  if (!tarjeta) return;

  // listarSesiones ya las ordena de la más reciente a la más antigua.
  const pendientes = sesiones.filter(function (s) { return !s.completa; });
  const pendiente = pendientes[0];

  tarjeta.hidden = !pendiente;

  // Con una sesión abierta no se puede empezar otra: el botón lo dice.
  const competir = document.getElementById('inicio-competir');
  const sub = document.getElementById('inicio-competir-sub');
  if (competir && sub) {
    competir.classList.toggle('cta--en-espera', !!pendiente);
    sub.textContent = pendiente
      ? 'Primero cierra la sesión de arriba'
      : 'Check-in y rutina · 4 minutos';
  }
  if (!pendiente) return;

  const partes = [formatearFecha(pendiente.fecha)];
  if (pendiente.deporte && variosDeportes()) partes.push(pendiente.deporte);
  if (pendientes.length > 1) partes.push('y ' + (pendientes.length - 1) + ' más');

  document.getElementById('inicio-pendiente-detalle').textContent =
    partes.join(' · ') + ' · Cuéntame cómo te fue';

  // Al tocarla, la reflexión completa ESA sesión en vez de crear otra.
  tarjeta.onclick = function () {
    localStorage.setItem(CLAVE_EN_CURSO, pendiente.id);
  };
}

AL_MOSTRAR.inicio = pintarInicio;

/* ============================================================
   10. DETALLES DE LA INTERFAZ
   ============================================================ */

/** Botones − y + de las horas de sueño. */
function activarContadorSueno() {
  const salida = document.getElementById('checkin-sueno');
  if (!salida) return;

  document.querySelectorAll('[data-paso]').forEach(function (boton) {
    boton.addEventListener('click', function () {
      const paso = Number.parseFloat(boton.dataset.paso);
      const actual = Number.parseFloat(salida.textContent);
      const nuevo = Math.min(14, Math.max(0, actual + paso));
      salida.textContent = nuevo.toFixed(1);
    });
  });
}

/** El número que acompaña al deslizador de rendimiento. */
function activarRangoRendimiento() {
  const rango = document.getElementById('reflexion-rendimiento');
  const salida = document.getElementById('reflexion-valor');
  if (!rango || !salida) return;

  rango.addEventListener('input', function () {
    salida.textContent = rango.value;
  });
}

/* ============================================================
   11. PWA — instalación y uso sin conexión (etapa 4.6)
   ============================================================ */

/**
 * Registra el service worker, que es el que guarda los archivos
 * de la app para que funcione sin internet.
 */
function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  // Cuando sube la VERSION de sw.js, el service worker nuevo entra en
  // servicio pero la página ya cargó los archivos viejos desde la caché.
  // Al detectar el relevo, recargamos una sola vez para quedar al día.
  // Sin esto, los cambios tardan dos visitas en aparecer y uno jura
  // que el despliegue falló.
  let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (recargando) return;
    recargando = true;
    window.location.reload();
  });

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js')
      .then(function (registro) {
        console.log('Service worker listo. Alcance:', registro.scope);
        // Buscar actualizaciones cada vez que se abre la app.
        registro.update().catch(function () { /* sin conexión: se intenta la próxima vez */ });
      })
      .catch(function (error) {
        console.warn('No se pudo registrar el service worker:', error);
      });
  });
}

/**
 * El navegador avisa cuando la app se puede instalar. Guardamos ese
 * aviso y mostramos nuestro propio botón, en vez del que trae el
 * navegador, que pasa desapercibido.
 */
function activarBotonInstalar() {
  const boton = document.getElementById('btn-instalar');
  const guiaIOS = document.getElementById('guia-ios');
  if (!boton) return;

  // ¿Ya está instalada? Entonces no hay nada que ofrecer.
  const yaInstalada =
    window.matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true;          // esta propiedad solo existe en iOS

  if (yaInstalada) return;

  // iPhone y iPad no disparan el evento de instalación: en Safari la
  // única vía es Compartir > Añadir a pantalla de inicio. Como no hay
  // forma de abrir ese menú desde la página, mostramos las instrucciones.
  const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (esIOS && guiaIOS) {
    guiaIOS.hidden = false;

    // En un dispositivo nuevo la app abre en la pantalla de perfil, no en
    // el inicio. Si es el caso, movemos la guía ahí para que se vea desde
    // el primer momento.
    DB.leerPerfil().then(function (perfil) {
      if (perfil) return;
      const referencia = document.querySelector('#perfil .empuje');
      if (referencia) referencia.parentNode.insertBefore(guiaIOS, referencia);
    });
    return;
  }

  let invitacion = null;

  window.addEventListener('beforeinstallprompt', function (evento) {
    evento.preventDefault();   // evitamos el aviso automático
    invitacion = evento;
    boton.hidden = false;
  });

  boton.addEventListener('click', function () {
    if (!invitacion) return;
    invitacion.prompt();
    invitacion.userChoice.then(function (resultado) {
      if (resultado.outcome === 'accepted') avisar('¡Kairós quedó instalada!');
      invitacion = null;
      boton.hidden = true;
    });
  });

  // Si ya está instalada, el botón sobra.
  window.addEventListener('appinstalled', function () {
    boton.hidden = true;
    avisar('¡Kairós quedó instalada!');
  });
}

/* ============================================================
   12. ARRANQUE
   ============================================================ */

function iniciar() {
  aplicarModo();
  escucharSistema();

  NUBE.alCambiarEstado(pintarNube);
  NUBE.iniciar();
  activarNube();

  activarPerfil();
  activarCheckin();
  activarDescartar();
  activarReflexion();
  activarFrases();
  activarRutina();
  activarAjustes();
  activarContadorSueno();
  activarRangoRendimiento();
  activarBotonInstalar();
  registrarServiceWorker();

  // Sembramos las frases de ejemplo y decidimos dónde abrir la app:
  // si ya hay perfil, directo al inicio; si no, en la pantalla de perfil.
  // Las frases dependen del deporte, así que no se pueden sembrar sin
  // perfil. Y hay que revisarlo en cada arranque, no solo al agregar un
  // deporte: quien ya usaba la app antes de que existiera el catálogo
  // tiene deportes sin ninguna frase, y sin esto se quedarían vacíos.
  cargarDeportes()
    .then(sembrarLoQueFalte)
    .then(DB.leerPerfil)
    .then(function (perfil) {
      // Un respaldo restaurado puede traer la preferencia de apariencia.
      if (perfil && perfil.modo) aplicarModo(perfil.modo);
      if (perfil && !window.location.hash) {
        window.location.hash = '#/inicio';
        return; // el evento hashchange se encarga de pintar
      }
      mostrarPantalla(rutaActual());
    })
    .catch(function (error) {
      console.error('No se pudo abrir la base de datos:', error);
      avisar('No se pudo abrir la base de datos local.');
      mostrarPantalla(rutaActual());
    });
}

document.addEventListener('DOMContentLoaded', iniciar);

/* ------------------------------------------------------------
   SIGUIENTE ETAPA (4.5): las gráficas con Chart.js, que leerán
   las sesiones con DB.listarSesiones().
   ------------------------------------------------------------ */
