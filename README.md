# Kairós

App para que cualquier deportista prepare su mente antes de competir y reflexione después.
Proyecto integrador de Soluciones de Programación Móvil — Eli del Rivero.

> *Tu momento, en paz.*

## Cómo abrirlo

**Opción rápida:** doble clic en `index.html`.

**Opción recomendada** (necesaria más adelante para el service worker). Abre una terminal
en esta carpeta y corre un servidor local:

```bash
python -m http.server 5500
```

Luego entra a <http://localhost:5500>.

En VS Code también sirve la extensión **Live Server**: clic derecho en `index.html` →
*Open with Live Server*.

## Qué hay en cada archivo

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | Todas las pantallas de la app, una debajo de otra. Solo se ve la activa. |
| `css/styles.css` | Los colores, tipografías y componentes. Arriba están las variables. |
| `js/app.js` | La navegación entre pantallas y los detalles de la interfaz. |
| `docs/` | Documentación del proyecto y prototipo. |

## Documentación

| Archivo | Contenido |
| --- | --- |
| `docs/requisitos.md` | Problema, usuario, RF, RNF, CRUD, historias de usuario y flujo |
| `docs/01-definicion-y-requisitos.pdf` | El documento completo, con la encuesta y el plan por etapas |
| `docs/prototipo/kairos-prototipo.pdf` | Las 8 pantallas diseñadas |
| `docs/prototipo/png/` | Cada pantalla por separado, en alta resolución |

## Cómo funciona la navegación

La app es de una sola página (SPA). Cada pantalla es una
`<section class="screen" id="inicio">`. El archivo `app.js` escucha los cambios de la
dirección del navegador y le pone la clase `is-active` a la pantalla que toca:

```
#/perfil     → Perfil
#/inicio     → Inicio
#/checkin    → Check-in previo
#/rutina     → Rutina pre-competencia
#/reflexion  → Reflexión
#/historial  → Historial
#/progreso   → Progreso
#/frases     → Frases de enfoque
```

Para navegar basta con un enlace normal: `<a href="#/inicio">`. No hay recargas.

## Cómo agregar una pantalla nueva

1. Agrega la `<section class="screen" id="tunombre" data-titulo="…" data-tabs="no">` en `index.html`.
2. Agrega `'tunombre'` al arreglo `PANTALLAS` en `app.js`.
3. Enlaza a ella con `<a href="#/tunombre">`.

`data-tabs="si"` hace que se vea la barra inferior; `data-tema="noche"` pone el fondo oscuro.
El id de la sección y el nombre en `PANTALLAS` deben ser idénticos, o la pantalla sale en blanco.

## Estado del proyecto

- [x] Etapa 1 — Definición
- [x] Etapa 2 — Requisitos
- [x] Etapa 3 — Prototipo
- [x] Etapa 4.1 — Estructura del proyecto
- [x] Etapa 4.2 — Navegación entre pantallas
- [ ] Etapa 4.3 — Base de datos local (IndexedDB)
- [ ] Etapa 4.4 — CRUD de sesiones y frases
- [ ] Etapa 4.5 — Gráficas con Chart.js
- [ ] Etapa 4.6 — PWA: manifest, íconos y service worker
- [ ] Etapa 4.7 — Publicar en Vercel
- [ ] Etapa 5 — Pruebas, documentación y presentación
