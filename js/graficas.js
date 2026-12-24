/* ============================================================
   KAIRÓS — graficas.js
   Etapa 4.5: visualización del progreso con Chart.js.

   Dos gráficas separadas, no una sola con dos ejes:
   la confianza va de 1 a 5 y el rendimiento de 1 a 10, y
   mezclar dos escalas distintas en un mismo eje hace que la
   gráfica mienta. Al ponerlas una debajo de otra, con las
   mismas fechas, se pueden comparar de un vistazo sin
   distorsionar ninguna de las dos.
   ============================================================ */

const GRAFICAS = (function () {

  /* ---------- Colores y tipografía, tomados del diseño ---------- */

  /*
     Los colores se leen de las variables CSS cada vez que se dibuja,
     en lugar de estar escritos aquí. Así las gráficas siguen al modo
     claro u oscuro igual que el resto de la app. Antes estaban fijos
     para el tema claro y en modo oscuro la rejilla salía blanca.
  */
  function colores() {
    const css = getComputedStyle(document.body);
    const leer = function (nombre) { return css.getPropertyValue(nombre).trim(); };
    const acento = leer('--acento');
    return {
      acento:  acento,
      relleno: conTransparencia(acento, 0.12),
      rejilla: leer('--linea'),
      apagado: leer('--apagado'),
      tinta:   leer('--tinta'),
      fondo:   leer('--superficie'),
      texto:   leer('--bg')
    };
  }

  /** '#B4512B' + 0.12 → 'rgba(180, 81, 43, 0.12)' */
  function conTransparencia(hex, alfa) {
    const h = hex.replace('#', '');
    const n = Number.parseInt(h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + alfa + ')';
  }

  const FUENTE = "'DM Sans', system-ui, sans-serif";

  let periodoDias = 42;              // el botón "6 semanas" viene activo
  let deporteElegido = '';           // vacío = todos los deportes
  const instancias = {};             // las gráficas ya dibujadas

  /* ---------- Línea vertical al pasar el dedo o el cursor ---------- */
  const cruz = {
    id: 'cruz',
    afterDraw: function (gráfica) {
      if (!gráfica.tooltip || !gráfica.tooltip.getActiveElements().length) return;
      const activo = gráfica.tooltip.getActiveElements()[0];
      const ctx = gráfica.ctx;
      const x = activo.element.x;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, gráfica.chartArea.top);
      ctx.lineTo(x, gráfica.chartArea.bottom);
      ctx.lineWidth = 1;
      ctx.strokeStyle = colores().apagado;
      ctx.stroke();
      ctx.restore();
    }
  };

  /* ---------- Una gráfica de línea ---------- */
  function dibujar(idCanvas, etiquetas, valores, titulo, maximo, paso) {
    const canvas = document.getElementById(idCanvas);
    if (!canvas) return;

    // Chart.js no permite dos gráficas sobre el mismo canvas:
    // si ya había una, la destruimos antes de volver a dibujar.
    if (instancias[idCanvas]) instancias[idCanvas].destroy();

    const C = colores();

    instancias[idCanvas] = new Chart(canvas, {
      type: 'line',
      data: {
        labels: etiquetas,
        datasets: [{
          label: titulo,
          data: valores,
          borderColor: C.acento,
          backgroundColor: C.relleno,
          borderWidth: 2,
          pointBackgroundColor: C.acento,
          pointBorderColor: C.fondo,
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7,
          tension: 0.25,
          // Curva suave que nunca rebasa los datos: no inventa un 5.3 entre un 5 y un 4.
          cubicInterpolationMode: 'monotone',
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        // Un solo dato por fecha: basta con señalar la columna.
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },     // una sola serie: la leyenda sobra
          tooltip: {
            backgroundColor: C.tinta,
            titleColor: C.texto,
            bodyColor: C.texto,
            titleFont: { family: FUENTE, size: 12 },
            bodyFont: { family: FUENTE, size: 13, weight: '700' },
            padding: 10,
            displayColors: false,
            callbacks: {
              label: function (contexto) {
                return titulo + ': ' + contexto.parsed.y;
              }
            }
          }
        },
        scales: {
          y: {
            min: 0,
            max: maximo,
            ticks: { stepSize: paso, color: C.apagado, font: { family: FUENTE, size: 11 } },
            grid: { color: C.rejilla, drawTicks: false },
            border: { display: false }
          },
          x: {
            // Medio espacio a cada lado: el primer y el último punto no
            // se enciman con los números del eje.
            offset: true,
            ticks: {
              color: C.apagado,
              font: { family: FUENTE, size: 11 },
              maxRotation: 0,
              autoSkipPadding: 14
            },
            grid: { display: false },
            border: { color: C.rejilla }
          }
        }
      },
      plugins: [cruz]
    });
  }

  /* ---------- Utilidades ---------- */

  function etiquetaFecha(iso) {
    return new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  }

  /** Deja solo las sesiones dentro del periodo elegido, de la más vieja a la más nueva. */
  function filtrar(sesiones) {
    const desde = periodoDias > 0
      ? Date.now() - periodoDias * 24 * 60 * 60 * 1000
      : 0;

    return sesiones
      .filter(function (s) { return new Date(s.fecha).getTime() >= desde; })
      .filter(function (s) { return !deporteElegido || s.deporte === deporteElegido; })
      .sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); });
  }

  /* ---------- El texto de "Lo que noté" ---------- */

  function calcularHallazgo(sesiones) {
    const completas = sesiones.filter(function (s) {
      return s.completa && typeof s.rendimiento === 'number';
    });

    if (completas.length < 3) {
      return 'Registra al menos tres sesiones completas y aquí aparecerá lo que tus propios datos revelan.';
    }

    // ¿Influye el descanso?
    const descansado = completas.filter(function (s) { return s.sueno >= 7; });
    const cansado = completas.filter(function (s) { return typeof s.sueno === 'number' && s.sueno < 7; });

    if (descansado.length >= 2 && cansado.length >= 2) {
      const diferencia = promedio(descansado.map(r => r.rendimiento)) -
                         promedio(cansado.map(r => r.rendimiento));
      if (Math.abs(diferencia) >= 0.5) {
        return 'Cuando duermes 7 horas o más, tu rendimiento ' +
               (diferencia > 0 ? 'sube ' : 'baja ') +
               Math.abs(diferencia).toFixed(1) + ' puntos en promedio.';
      }
    }

    // ¿Influye la confianza con la que llegas?
    const seguro = completas.filter(function (s) { return s.confianza >= 4; });
    const dudando = completas.filter(function (s) { return s.confianza <= 2; });

    if (seguro.length >= 2 && dudando.length >= 2) {
      const diferencia = promedio(seguro.map(r => r.rendimiento)) -
                         promedio(dudando.map(r => r.rendimiento));
      if (Math.abs(diferencia) >= 0.5) {
        return 'Cuando llegas con la confianza alta, tu rendimiento es ' +
               Math.abs(diferencia).toFixed(1) + ' puntos ' +
               (diferencia > 0 ? 'mejor' : 'peor') + ' que cuando llegas dudando.';
      }
    }

    // Si no hay un patrón claro todavía, al menos damos el resumen.
    const mejor = completas.reduce(function (a, b) {
      return b.rendimiento > a.rendimiento ? b : a;
    });
    return 'Tu promedio es ' + promedio(completas.map(r => r.rendimiento)) +
           ' de 10, y tu mejor sesión fue el ' + etiquetaFecha(mejor.fecha) +
           ' con ' + mejor.rendimiento + '.';
  }

  /* ---------- La tabla de datos (accesibilidad) ---------- */

  function pintarTabla(sesiones) {
    const cuerpo = document.querySelector('#progreso-tabla tbody');
    if (!cuerpo) return;
    cuerpo.innerHTML = '';

    sesiones.slice().reverse().forEach(function (s) {
      const fila = document.createElement('tr');
      [
        etiquetaFecha(s.fecha),
        s.ansiedad || '—',
        s.confianza || '—',
        typeof s.sueno === 'number' ? s.sueno : '—',
        s.rendimiento || '—'
      ].forEach(function (valor) {
        const celda = document.createElement('td');
        celda.textContent = valor;
        fila.appendChild(celda);
      });
      cuerpo.appendChild(fila);
    });
  }

  /* ---------- El filtro por deporte ---------- */

  /*
     Solo tiene sentido si el usuario practica más de un deporte:
     comparar el rendimiento de basquetbol con el de atletismo en una
     misma línea no diría nada útil.
  */
  function prepararSelectorDeporte() {
    const campo = document.getElementById('progreso-campo-deporte');
    const select = document.getElementById('progreso-deporte');
    if (!campo || !select) return;

    const varios = typeof variosDeportes === 'function' && variosDeportes();
    campo.hidden = !varios;

    if (!varios) {
      deporteElegido = '';
      return;
    }

    /*
       Se vuelve a llenar en cada visita. Antes se llenaba solo la
       primera vez, así que al quitar un deporte seguía apareciendo y
       al agregar otro no salía. Si el deporte elegido ya no existe,
       se regresa a "Todos mis deportes".
    */
    llenarSelectDeportes(select, 'Todos mis deportes');
    if (deporteElegido && deportesActuales.indexOf(deporteElegido) === -1) {
      deporteElegido = '';
    }
    select.value = deporteElegido;

    // El listener sí se pone una sola vez.
    if (!select.dataset.escuchando) {
      select.dataset.escuchando = 'si';
      select.addEventListener('change', function () {
        deporteElegido = select.value;
        pintar();
      });
    }
  }

  /* ---------- Repintar todo ---------- */

  function pintar() {
    const vacio = document.getElementById('progreso-vacio');
    const contenedor = document.getElementById('progreso-graficas');
    const hallazgo = document.getElementById('progreso-hallazgo');
    if (!contenedor) return;

    prepararSelectorDeporte();

    DB.listarSesiones().then(function (todas) {
      const sesiones = filtrar(todas);

      const conConfianza = sesiones.filter(function (s) { return typeof s.confianza === 'number'; });
      const conRendimiento = sesiones.filter(function (s) { return typeof s.rendimiento === 'number'; });

      const hayGrafica = conConfianza.length >= 2 || conRendimiento.length >= 2;
      vacio.hidden = hayGrafica;
      contenedor.hidden = !hayGrafica;
      hallazgo.textContent = calcularHallazgo(sesiones);

      // Sin gráfica no hay nada que mostrar, pero la tabla se vacía de
      // todas formas: si no, al filtrar por un deporte con pocas sesiones
      // se quedarían guardadas las filas del filtro anterior.
      if (!hayGrafica) {
        pintarTabla(sesiones);
        return;
      }

      // Cada tarjeta se oculta si no tiene al menos dos puntos que unir.
      document.getElementById('tarjeta-confianza').hidden = conConfianza.length < 2;
      document.getElementById('tarjeta-rendimiento').hidden = conRendimiento.length < 2;

      if (conConfianza.length >= 2) {
        dibujar(
          'grafica-confianza',
          conConfianza.map(function (s) { return etiquetaFecha(s.fecha); }),
          conConfianza.map(function (s) { return s.confianza; }),
          'Confianza', 5, 1
        );
        describir('grafica-confianza', 'Confianza antes de competir, de 1 a 5', conConfianza, 'confianza');
      }

      if (conRendimiento.length >= 2) {
        dibujar(
          'grafica-rendimiento',
          conRendimiento.map(function (s) { return etiquetaFecha(s.fecha); }),
          conRendimiento.map(function (s) { return s.rendimiento; }),
          'Rendimiento', 10, 2
        );
        describir('grafica-rendimiento', 'Rendimiento, de 1 a 10', conRendimiento, 'rendimiento');
      }

      pintarTabla(sesiones);
    });
  }

  /** Describe la gráfica para quien usa lector de pantalla. */
  function describir(idCanvas, titulo, sesiones, campo) {
    const canvas = document.getElementById(idCanvas);
    if (!canvas) return;
    const valores = sesiones.map(function (s) { return s[campo]; });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label',
      titulo + '. ' + sesiones.length + ' sesiones, promedio ' + promedio(valores) +
      '. Los datos están en la tabla debajo de las gráficas.');
  }

  /* ---------- Botones ---------- */

  function activar() {
    // Periodo: 6 semanas, 3 meses, todo
    document.querySelectorAll('[data-periodo]').forEach(function (boton) {
      boton.addEventListener('click', function () {
        document.querySelectorAll('[data-periodo]').forEach(function (otro) {
          otro.classList.toggle('is-active', otro === boton);
          otro.setAttribute('aria-pressed', otro === boton ? 'true' : 'false');
        });
        periodoDias = Number(boton.dataset.periodo);
        pintar();
      });
    });

    // Mostrar u ocultar la tabla de datos
    const boton = document.getElementById('progreso-tabla-btn');
    const tabla = document.getElementById('progreso-tabla');
    if (boton && tabla) {
      boton.addEventListener('click', function () {
        const abierta = !tabla.hidden;
        tabla.hidden = abierta;
        boton.setAttribute('aria-expanded', abierta ? 'false' : 'true');
        boton.textContent = abierta ? 'Ver los datos' : 'Ocultar los datos';
      });
    }
  }

  document.addEventListener('DOMContentLoaded', activar);

  return { pintar: pintar };

})();

// El enrutador de app.js repinta las gráficas al entrar a la pantalla.
AL_MOSTRAR.progreso = GRAFICAS.pintar;
