/* ============================================================
   KAIRÓS — app.js
   Etapa 1 y 2: estructura y navegación entre pantallas.
   Todo vive en una sola página (index.html); lo que cambia es
   qué <section class="screen"> está visible. A eso se le llama
   SPA (Single Page Application) y es lo que hace que la app se
   sienta rápida, como una app nativa.
   ============================================================ */

/* ---------- 1. Las pantallas que existen ---------- */
// El id de cada <section class="screen"> en index.html.
const PANTALLAS = [
  'perfil', 'inicio', 'checkin', 'rutina',
  'reflexion', 'historial', 'progreso', 'frases'
];

const PANTALLA_INICIAL = 'perfil';

/* ---------- 2. El enrutador ---------- */
/**
 * Lee la dirección actual (#/inicio) y devuelve el id de la pantalla.
 * Si la dirección no existe, regresa la pantalla inicial.
 */
function rutaActual() {
  const id = window.location.hash.replace(/^#\/?/, '');
  return PANTALLAS.includes(id) ? id : PANTALLA_INICIAL;
}

/**
 * Muestra una pantalla y esconde las demás.
 */
function mostrarPantalla(id) {
  const pantallas = document.querySelectorAll('.screen');
  let activa = null;

  pantallas.forEach(function (pantalla) {
    const esta = pantalla.id === id;
    pantalla.classList.toggle('is-active', esta);
    if (esta) activa = pantalla;
  });

  if (!activa) return;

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

  // Detalles de cortesía: subir el scroll y cambiar el título de la pestaña.
  window.scrollTo(0, 0);
  document.title = 'Kairós · ' + (activa.dataset.titulo || '');
}

// Cada vez que cambia la dirección (#/algo), cambiamos de pantalla.
window.addEventListener('hashchange', function () {
  mostrarPantalla(rutaActual());
});

/* ---------- 3. Detalles de la interfaz ---------- */

/** Fecha de hoy en la pantalla de inicio: "Lunes 21 de septiembre". */
function pintarFecha() {
  const destino = document.getElementById('inicio-fecha');
  if (!destino) return;
  const texto = new Date().toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
  destino.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Botones − y + de las horas de sueño. */
function activarContadorSueno() {
  const salida = document.getElementById('checkin-sueno');
  if (!salida) return;

  document.querySelectorAll('[data-paso]').forEach(function (boton) {
    boton.addEventListener('click', function () {
      const paso = parseFloat(boton.dataset.paso);
      const actual = parseFloat(salida.textContent);
      // Lo dejamos entre 0 y 14 horas para que no se vaya a números raros.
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

/* ---------- 4. Arranque ---------- */
function iniciar() {
  pintarFecha();
  activarContadorSueno();
  activarRangoRendimiento();
  mostrarPantalla(rutaActual());
}

document.addEventListener('DOMContentLoaded', iniciar);

/* ------------------------------------------------------------
   SIGUIENTE ETAPA (3 y 4): la base de datos y el CRUD.
   Aquí llegarán las funciones:
     crearSesion, listarSesiones, actualizarSesion, eliminarSesion
     crearFrase,  listarFrases,   actualizarFrase,  eliminarFrase
   guardando todo en IndexedDB, dentro del propio celular.
   ------------------------------------------------------------ */
