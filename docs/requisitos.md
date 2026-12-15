# Kairós — Definición y requisitos

Proyecto integrador · Soluciones de Programación Móvil · Eli del Rivero

> El documento completo, con la encuesta de validación y el plan por etapas, está en
> `01-definicion-y-requisitos.pdf`, en esta misma carpeta.

## El problema

Muchos deportistas amateur entrenan su cuerpo pero no su mente. La ansiedad, la falta de
confianza y el mal descanso afectan su rendimiento, y no tienen una forma sencilla de
prepararse mentalmente ni de ver esos patrones.

**Usuario objetivo.** Deportistas de 15 a 30 años de cualquier disciplina, en equipos
escolares, universitarios, clubes o ligas locales, que compiten con regularidad y no tienen
acceso a un psicólogo deportivo.

**Objetivo general.** Desarrollar una PWA que guíe la preparación mental de deportistas antes
y después de competir, y muestre la relación entre su estado mental y su rendimiento.

## Requisitos funcionales

| ID | Requisito | Prioridad | Estado |
| --- | --- | --- | --- |
| RF01 | Crear y editar un perfil local: nombre, deportes, tipo individual o de equipo, foto y activar o no el módulo de fe | Alta | Implementado |
| RF02 | Registrar check-in previo: ansiedad, energía, confianza (1 a 5) y horas de sueño | Alta | Implementado |
| RF03 | Reproducir una rutina guiada de respiración con temporizador animado | Alta | Implementado |
| RF04 | Mostrar frases de enfoque personalizadas por el usuario | Alta | Implementado |
| RF05 | Mostrar un versículo o frase del día y un paso de oración en la rutina, si el módulo de fe está activo | Media | Implementado |
| RF06 | Registrar reflexión post partido: qué salió bien, qué mejorar y cómo me sentí | Alta | Implementado |
| RF07 | Registrar rendimiento general: autoevaluación del 1 al 10 | Alta | Implementado |
| RF08 | Consultar el historial de sesiones y editar o eliminar registros | Alta | Implementado |
| RF09 | Ver gráficas de estado mental y rendimiento a lo largo del tiempo | Media | Implementado |
| RF10 | Exportar los datos a un archivo de respaldo y volver a importarlos | Baja | Implementado |
| RF11 | Enviar un recordatorio para registrar el check-in o la reflexión | Media | Pendiente |
| RF12 | Registrar varios deportes en un mismo perfil, y separar sesiones y frases por deporte | Media | Implementado |

RF11 queda fuera del MVP por una razón técnica, no de tiempo: las notificaciones push
requieren permiso del navegador y, en iOS, solo funcionan si la app está instalada en la
pantalla de inicio. Se documenta como la siguiente función a desarrollar.

## Requisitos no funcionales

| ID | Requisito | Tipo |
| --- | --- | --- |
| RNF01 | Instalable en Android e iOS como PWA desde el navegador | Portabilidad |
| RNF02 | Funcionar sin conexión después de la primera carga | Disponibilidad |
| RNF03 | Completar un check-in en menos de 60 segundos | Usabilidad |
| RNF04 | Guardar los datos solo en el dispositivo (IndexedDB), sin enviarlos a servidores | Privacidad |
| RNF05 | Diseño responsivo desde 360 px de ancho, con modo oscuro | Usabilidad |
| RNF06 | Cargar cada pantalla en menos de 2 segundos | Rendimiento |
| RNF07 | Contraste y tamaño de texto legibles según WCAG AA | Accesibilidad |

## CRUD (requisito del curso)

La app tiene tres entidades con CRUD completo, todas guardadas en IndexedDB.

| Entidad | Crear | Leer | Actualizar | Eliminar |
| --- | --- | --- | --- | --- |
| Sesión (check-in + reflexión + rendimiento) | Al hacer el check-in | Historial y gráficas | Editar una sesión pasada | Borrar una sesión |
| Frase de enfoque | Agregar frase propia | Lista y rutina pre-competencia | Editar texto | Borrar frase |
| Perfil | Alta en la primera apertura | Saludo de inicio y pantalla Perfil | Editar nombre, deportes, tipo, foto y módulo de fe | Borrar todos mis datos |

Las cinco operaciones viven en `js/db.js` (`crear`, `listar`, `obtener`, `actualizar`,
`eliminar`) y son las mismas para las tres entidades. Las pantallas solo las llaman.

## Historias de usuario

1. Como atleta, quiero registrar cómo me siento antes de jugar para darme cuenta de mis patrones.
2. Como atleta nervioso, quiero una rutina de respiración guiada para calmarme antes del partido.
3. Como atleta creyente, quiero un momento de oración en mi rutina para jugar con paz.
4. Como atleta, quiero anotar qué salió bien y qué mejorar para aprender de cada partido.
5. Como atleta, quiero ver gráficas de mi estado mental y mis estadísticas para entender cómo influye mi mente en mi juego.
6. Como usuario, quiero que mis datos se queden en mi celular para sentirme seguro al escribir lo que siento.
7. Como atleta que practica más de un deporte, quiero separar mis registros por disciplina para que las gráficas de una no contaminen las de la otra.
8. Como usuario que va a cambiar de teléfono, quiero descargar una copia de mis datos para no perder mi historial.

## Flujo principal — día de partido

```mermaid
flowchart LR
    A[Inicio] --> B[Check-in previo]
    B --> C[Rutina pre-juego]
    C --> D[Partido]
    D --> E[Reflexión y estadísticas]
    E --> F[Historial y gráficas]
```

## Tecnología

| Parte | Herramienta | Para qué |
| --- | --- | --- |
| Interfaz | HTML, CSS y JavaScript sin framework | Pantallas y lógica |
| Instalación | manifest.json | Nombre, ícono y colores al instalar |
| Sin conexión | Service worker | Guardar archivos en caché |
| Datos | IndexedDB | Guardar registros y foto en el celular |
| Gráficas | Chart.js 4.6.3, alojado en el propio proyecto | Estado mental vs. rendimiento |
| Tipografías | Fraunces y DM Sans, alojadas en el proyecto | Que el texto se vea igual sin conexión |
| Prototipo | Claude Design | Diseño de pantallas |
| Control de versiones | Git y GitHub | Historial del código |
| Publicación | Vercel | Hosting gratuito con HTTPS y despliegue automático |

**Sin dependencias externas en tiempo de ejecución.** Chart.js y las tipografías viven dentro
del repositorio, no en un CDN. Si se cargaran desde internet, la app dejaría de cumplir el
RNF02: sin conexión se rompería la pantalla de progreso y el texto cambiaría de tipografía.

**Tamaño.** 2,714 líneas de código propio y 496 KB en total, sin contar la documentación.

**Alcance mínimo (MVP):** RF01 a RF10 y RF12, instalable y sin conexión. Cumplido.

**Mejoras futuras:** recordatorios (RF11), metas y rachas, compartir el progreso con el
entrenador de forma opcional, audios breves de calma, y métricas propias de cada deporte
(tiros anotados en básquetbol, tiempos en atletismo) ahora que el perfil ya distingue
entre disciplinas.

## Arquitectura

La app es una **SPA**: las nueve pantallas viven en `index.html` como secciones y solo una
lleva la clase `is-active` a la vez. El enrutador escucha el evento `hashchange`, así que
navegar entre pantallas no recarga nada.

| Archivo | Responsabilidad |
| --- | --- |
| `index.html` | Las nueve pantallas y la barra de navegación |
| `css/styles.css` | Estilos, variables de color y modo oscuro |
| `js/db.js` | IndexedDB envuelto en promesas: el CRUD, exportar e importar |
| `js/app.js` | Enrutador, formularios, rutina y lógica de cada pantalla |
| `js/graficas.js` | Las dos gráficas, el hallazgo y la tabla de datos |
| `sw.js` | Service worker: caché e instalación |
| `manifest.json` | Metadatos de instalación |

Pantallas: Perfil (alta), Inicio, Check-in, Rutina, Reflexión, Historial, Progreso, Frases
y Perfil (edición).

### Modelo de datos

Tres almacenes en IndexedDB:

- **`sesiones`** — `id` autoincremental, índice por fecha. Guarda fecha, deporte, ansiedad,
  energía, confianza, horas de sueño y, al completarse, rendimiento y reflexión.
- **`frases`** — `id` autoincremental. Guarda el texto y, opcionalmente, el deporte al que
  pertenece. Sin deporte significa "para todos".
- **`perfil`** — un solo registro con clave fija `actual`. Nombre, lista de deportes, tipo,
  módulo de fe y la foto como Blob.

**Migración.** Las primeras versiones guardaban un solo deporte en el campo `deporte`.
Al introducir la lista `deportes`, en lugar de pedirle al usuario que capturara su perfil otra
vez, `leerPerfil()` convierte el formato viejo al nuevo en el momento de leerlo. Nadie que ya
usara la app perdió datos.

## Decisiones técnicas y hallazgos

Estos puntos salieron de probar la app en dispositivos reales, no de la teoría.

**Dos gráficas, nunca una con dos ejes.** La confianza va de 1 a 5 y el rendimiento de 1 a 10.
Meter ambas escalas en un solo eje haría que las líneas se crucen por casualidad y sugieran
relaciones que no existen. Son dos gráficas apiladas con la misma escala de tiempo.

**En iPhone no existe el botón de instalar.** Safari nunca dispara el evento
`beforeinstallprompt`, que es el que permite ofrecer la instalación con un botón. Es una
restricción de Apple. La app detecta iOS y muestra las instrucciones manuales (Compartir →
Agregar a inicio) en su lugar.

**En iOS, la app instalada y Safari no comparten datos.** Cada una tiene su propio
almacenamiento. Si el usuario capturó sesiones en Safari y luego instala la app, empieza
vacía. Esto refuerza el valor de RF10: el respaldo es la única forma de mover los datos.

**Safari borra el almacenamiento tras 7 días sin visitas**, pero las apps agregadas a la
pantalla de inicio están exentas. Es un argumento concreto para pedirle al usuario que la
instale en vez de usarla como página.

**El atributo `hidden` necesitó una regla explícita.** Las clases propias con `display: flex`
le ganaban en especificidad a la regla del navegador, así que los elementos ocultos seguían
viéndose. Se resolvió con `[hidden] { display: none !important; }`.

**Los selectores de deporte solo aparecen con más de un deporte.** Quien practica una sola
disciplina no ve ningún control extra: el check-in, las frases y las gráficas se ven
exactamente igual que antes del cambio.

## Pruebas realizadas

Cada etapa se verificó ejecutando la app en un navegador real y revisando la consola, no por
inspección del código.

| Prueba | Qué se verificó | Resultado |
| --- | --- | --- |
| CRUD completo | Crear, leer, editar y eliminar en las tres entidades; persistencia tras recargar | 10 de 10 comprobaciones |
| Gráficas | Estado vacío, pintado con datos, filtro por periodo, tabla accesible | Correcto |
| PWA sin conexión | 14 archivos en caché, la app abre y el CRUD funciona sin red | Correcto |
| Rutina guiada | Ciclo de respiración 4-4-6, cuatro repeticiones, temporizador de oración | Correcto |
| Migración de datos | Perfil con formato viejo convertido sin pérdida | Correcto |
| Respaldo | Exportar, vaciar, importar y recuperar todo incluida la foto | Idéntico al original |
| Archivo inválido | Importar un JSON ajeno no destruye los datos existentes | Rechazado con aviso |

En todas las corridas la consola terminó sin errores.

## Validación con usuarios

Encuesta de 17 preguntas publicada en Tally (<https://tally.so/r/2E2WVA>), aplicada entre el 22 y
el 25 de septiembre de 2026. **10 respuestas completas.**

### Resultados principales

| Indicador | Resultado |
| --- | --- |
| Intención de uso (1 a 5) | **4.2 de promedio**; ninguna respuesta por debajo de 3 |
| Dificultad más frecuente | Miedo a fallar o decepcionar: **7 de 10** |
| Ansiedad o nervios | 6 de 10 |
| Falta de confianza / mal descanso | 5 de 10 cada uno |
| Me frustro tras un error | 3 de 10 |
| Sin rutina previa establecida | 9 de 10 no la tienen siempre |
| No llevan ningún registro | 8 de 10; de ellos, 7 dicen que les gustaría |
| La fe es parte de su vida deportiva | 8 de 10 |
| Aceptan el momento de oración | 10 de 10 (4 lo quieren opcional, 0 lo rechazan) |
| Dedicarían 3 minutos o más | 7 de 10 |
| Importancia de la privacidad (1 a 5) | 3.3 de promedio |

### Funciones más votadas

Cada persona eligió un máximo de 3 opciones, de un total de 30 votos.

| Función | Votos |
| --- | --- |
| Registrar cómo me siento antes de competir | 6 |
| Gráficas de mi mente vs. mi rendimiento | 5 |
| Recordatorios | 5 |
| Metas y rachas | 5 |
| Versículo o frase del día | 5 |
| Respiración guiada | 2 |
| Diario después de competir | 1 |
| Frases de enfoque personalizadas | 1 |

### Decisiones tomadas a partir de los resultados

1. **El problema central se reorienta.** No es la ansiedad genérica, sino el miedo a fallar o
   decepcionar. Las frases de enfoque y las preguntas de la reflexión apuntan a ese punto.
2. **El módulo de fe queda validado como opcional.** Nadie lo rechazó, pero 4 personas pidieron
   poder desactivarlo, que es justo como está diseñado.
3. **Los recordatorios suben a requisito** (RF11, prioridad media): empataron con las gráficas y
   son lo que evita que el usuario abandone el hábito.
4. **La respiración guiada conserva su prioridad alta** pese a sus 2 votos. Al forzar un máximo de
   3 opciones, las funciones novedosas le ganan a las obvias; la respiración sigue siendo el
   núcleo del concepto.
5. **La privacidad deja de ser argumento principal.** Con 3.3 de promedio importa menos de lo
   previsto, aunque se mantiene la decisión técnica de almacenamiento local.

### Ideas nuevas que surgieron

- Compartir el progreso con el entrenador, de forma opcional.
- Audios o videos breves para calmarse antes y consejos después de competir.
- Un segundo tono de frases, más directo y menos suave.

### Limitación de la muestra

6 de las 10 respuestas provienen de practicantes de básquetbol y 8 de personas entre 19 y 24
años. La muestra está sesgada hacia el círculo cercano del autor y no es representativa del
universo de deportistas amateur.
