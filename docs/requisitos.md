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

| ID | Requisito | Prioridad |
| --- | --- | --- |
| RF01 | Crear un perfil local: nombre, deporte, tipo individual o de equipo, posición o prueba opcional, y activar o no el módulo de fe | Alta |
| RF02 | Registrar check-in previo: ansiedad, energía, confianza (1 a 5) y horas de sueño | Alta |
| RF03 | Reproducir una rutina guiada de respiración con temporizador animado | Alta |
| RF04 | Mostrar frases de enfoque personalizadas por el usuario | Alta |
| RF05 | Mostrar un versículo o frase del día y un paso de oración en la rutina, si el módulo de fe está activo | Media |
| RF06 | Registrar reflexión post partido: qué salió bien, qué mejorar y cómo me sentí | Alta |
| RF07 | Registrar rendimiento general: autoevaluación del 1 al 10, resultado, duración y una métrica libre definida por el usuario | Alta |
| RF08 | Consultar el historial de sesiones y editar o eliminar registros | Alta |
| RF09 | Ver gráficas de estado mental y rendimiento a lo largo del tiempo | Media |
| RF10 | Exportar los datos a un archivo como respaldo | Baja |
| RF11 | Enviar un recordatorio para registrar el check-in o la reflexión | Media |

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

La app tiene dos CRUD completos guardados en IndexedDB.

| Entidad | Crear | Leer | Actualizar | Eliminar |
| --- | --- | --- | --- | --- |
| Sesión (check-in + reflexión + rendimiento) | Al hacer el check-in | Historial y estadísticas | Editar una sesión pasada | Borrar una sesión |
| Frase de enfoque | Agregar frase propia | Lista y rutina pre-competencia | Editar texto | Borrar frase |

## Historias de usuario

1. Como atleta, quiero registrar cómo me siento antes de jugar para darme cuenta de mis patrones.
2. Como atleta nervioso, quiero una rutina de respiración guiada para calmarme antes del partido.
3. Como atleta creyente, quiero un momento de oración en mi rutina para jugar con paz.
4. Como atleta, quiero anotar qué salió bien y qué mejorar para aprender de cada partido.
5. Como atleta, quiero ver gráficas de mi estado mental y mis estadísticas para entender cómo influye mi mente en mi juego.
6. Como usuario, quiero que mis datos se queden en mi celular para sentirme seguro al escribir lo que siento.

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
| Interfaz | HTML, CSS, JavaScript | Pantallas y lógica |
| Instalación | manifest.json | Nombre, ícono y colores al instalar |
| Sin conexión | Service worker | Guardar archivos en caché |
| Datos | IndexedDB | Guardar registros en el celular |
| Gráficas | Chart.js | Estado mental vs. rendimiento |
| Prototipo | Claude Design | Diseño de pantallas |
| Publicación | Vercel | Hosting gratuito con HTTPS |

**Alcance mínimo (MVP):** RF01 a RF09, instalable y sin conexión.

**Mejoras futuras:** metas y rachas, compartir el progreso con el entrenador (opcional),
audios breves de calma, login y respaldo con Firebase, módulos con métricas específicas por
deporte.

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
