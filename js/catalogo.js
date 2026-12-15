/* ============================================================
   KAIRÓS — catalogo.js
   Frases de arranque para los deportes más comunes.

   Cuando alguien agrega un deporte, la app le siembra frases
   pensadas para la cabeza de ESE deporte. No son adorno: cada
   una ataca la dificultad mental propia de la disciplina (el
   error público en básquetbol, el dolor sostenido en atletismo,
   el miedo de estar solo frente a otro en boxeo).

   El usuario escribe el nombre de su deporte a mano, así que
   hay que reconocer "basketball", "básquet" y "baloncesto" como
   la misma cosa. De eso se encarga la lista de alias.

   Si el deporte no está aquí, la app no inventa nada: invita al
   usuario a escribir las suyas, que siempre funcionan mejor.
   ============================================================ */

const CATALOGO = (function () {

  /* ---------- 1. El catálogo ---------- */

  /*
     Ojo con el orden: "futbol americano" contiene la palabra
     "futbol", así que el americano tiene que ir primero o el
     buscador lo confundiría con el soccer.
  */
  const DEPORTES = [
    {
      nombre: 'Fútbol americano',
      alias: ['futbol americano', 'americano', 'nfl', 'tocho'],
      frases: [
        'Salgo al campo con calma, no con miedo.',
        'Una jugada mala no define mi juego.',
        'Lo único que controlo es el siguiente snap.',
        'Jugada por jugada: esta es la única que existe.',
        'Hago mi asignación, no la del de al lado.',
        'Me levanto más rápido de lo que me tiran.',
        'Disciplina antes que fuerza.'
      ]
    },
    {
      nombre: 'Básquetbol',
      alias: ['basquet', 'basket', 'baloncesto', 'nba'],
      frases: [
        'Entro a la duela con calma, no con miedo.',
        'Un tiro fallado no define mi partido.',
        'Lo único que controlo es la siguiente posesión.',
        'El siguiente tiro no sabe que fallé el anterior.',
        'Defiendo primero; el tiro llega solo.',
        'Pido el balón aunque vaya fallando.',
        'Mi energía contagia a los cuatro de al lado.'
      ]
    },
    {
      nombre: 'Fútbol',
      alias: ['futbol', 'soccer', 'futsal', 'balompie'],
      frases: [
        'Entro a la cancha con calma, no con miedo.',
        'Un pase perdido no define mi partido.',
        'Lo único que controlo es la siguiente jugada.',
        'El partido dura noventa minutos; mi error duró tres segundos.',
        'Si no me llega el balón, me muevo hasta que llegue.',
        'Hablo con mis compañeros, no con el árbitro.',
        'Presiono una vez más de las que quiero.'
      ]
    },
    {
      nombre: 'Boxeo',
      alias: ['boxeo', 'box', 'boxing', 'boxeador'],
      frases: [
        'Subo al ring con calma, no con miedo.',
        'Un golpe recibido no define mi pelea.',
        'Lo único que controlo es el siguiente round.',
        'Respiro entre golpe y golpe.',
        'La guardia sube cuando estoy cansado, no cuando estoy fresco.',
        'Él también está cansado.',
        'Un asalto a la vez.'
      ]
    },
    {
      nombre: 'Atletismo',
      alias: ['atletismo', 'atletico', 'pista', 'running', 'correr', 'carrera', 'maraton', 'track'],
      frases: [
        'Me paro en la línea con calma, no con miedo.',
        'Una mala salida no define mi carrera.',
        'Lo único que controlo es el siguiente kilómetro.',
        'Corro mi carrera, no la del de junto.',
        'El dolor avisa, no decide.',
        'Los primeros metros son de la cabeza; el resto, de las piernas.',
        'Suelto los hombros.'
      ]
    },
    {
      nombre: 'Natación',
      alias: ['natacion', 'nadar', 'nado', 'swimming', 'alberca'],
      frases: [
        'Me subo al banco con calma, no con miedo.',
        'Un mal viraje no define mi prueba.',
        'Lo único que controlo es el siguiente largo.',
        'Técnica primero; la velocidad viene detrás.',
        'Cuento mis brazadas, no a los de al lado.',
        'El viraje es donde se gana.',
        'Respiro y sigo.'
      ]
    },
    {
      nombre: 'Voleibol',
      alias: ['voleibol', 'volleyball', 'voley', 'volei', 'volibol'],
      frases: [
        'Entro a la duela con calma, no con miedo.',
        'Un punto perdido no define mi set.',
        'Lo único que controlo es la siguiente jugada.',
        'El punto anterior ya no existe.',
        'Hablo antes de que caiga el balón.',
        'Salto al bloqueo aunque vaya perdiendo.',
        'Mi recepción le da vida al equipo.'
      ]
    },
    {
      nombre: 'Tenis',
      alias: ['tenis', 'tennis', 'padel', 'badminton'],
      frases: [
        'Entro a la cancha con calma, no con miedo.',
        'Un juego perdido no define mi partido.',
        'Lo único que controlo es el siguiente punto.',
        'Un punto a la vez; el marcador no juega.',
        'Entre punto y punto respiro y suelto la raqueta.',
        'Mi segundo servicio también es mío.',
        'Muevo los pies antes que la raqueta.'
      ]
    },
    {
      nombre: 'Béisbol',
      alias: ['beisbol', 'baseball', 'softbol', 'softball'],
      frases: [
        'Me paro en la caja con calma, no con miedo.',
        'Un ponche no define mi juego.',
        'Lo único que controlo es el siguiente lanzamiento.',
        'Fallar siete de diez veces es ser de los mejores.',
        'Veo la pelota, no el marcador.',
        'Cada entrada empieza de cero.',
        'Mi turno llega; lo espero tranquilo.'
      ]
    },
    {
      nombre: 'Ciclismo',
      alias: ['ciclismo', 'bici', 'bicicleta', 'cycling', 'mtb', 'ruta'],
      frases: [
        'Arranco con calma, no con miedo.',
        'Una mala subida no define mi carrera.',
        'Lo único que controlo es el siguiente kilómetro.',
        'Mi ritmo, mi carrera.',
        'La subida se acaba; mis piernas no.',
        'Respiro parejo aunque duela.',
        'Relajo los hombros y las manos.'
      ]
    },
    {
      nombre: 'Gimnasia',
      alias: ['gimnasia', 'gymnastics', 'artistica', 'ritmica'],
      frases: [
        'Me presento con calma, no con miedo.',
        'Una caída no define mi rutina.',
        'Lo único que controlo es el siguiente elemento.',
        'Confío en lo que entrené mil veces.',
        'Veo la rutina completa antes de empezar.',
        'Un elemento a la vez.',
        'Si caigo, me levanto y sigo en el mismo compás.'
      ]
    },
    {
      nombre: 'Patinaje artístico',
      alias: ['patinaje', 'patinar', 'skating', 'hielo', 'patin'],
      frases: [
        'Salgo al hielo con calma, no con miedo.',
        'Una caída no define mi programa.',
        'Lo único que controlo es el siguiente elemento.',
        'Mi programa no se acaba con una caída.',
        'Siento la música antes de pensar el salto.',
        'Confío en mi filo.',
        'La presentación también cuenta: la sigo hasta la última nota.'
      ]
    },
    {
      nombre: 'Artes marciales',
      alias: ['artes marciales', 'karate', 'taekwondo', 'judo', 'jiu jitsu', 'jiujitsu',
              'mma', 'lucha', 'kickboxing', 'muay thai', 'kung fu'],
      frases: [
        'Piso el tatami con calma, no con miedo.',
        'Un punto en contra no define mi combate.',
        'Lo único que controlo es el siguiente intercambio.',
        'Controlo mi respiración antes que a mi rival.',
        'El respeto no me quita fuerza.',
        'Técnica limpia aunque vaya perdiendo.',
        'Un combate a la vez.'
      ]
    },
    {
      nombre: 'Gimnasio',
      alias: ['gimnasio', 'gym', 'pesas', 'crossfit', 'halterofilia', 'powerlifting', 'fuerza'],
      frases: [
        'Empiezo con calma, no con prisa.',
        'Una serie fallida no define mi entrenamiento.',
        'Lo único que controlo es la siguiente repetición.',
        'Hoy compito contra mi serie anterior.',
        'La forma primero; el peso después.',
        'Una repetición más de la que creía poder.',
        'Descansar también es entrenar.'
      ]
    }
  ];

  /* ---------- 2. Versículos para el momento de competir ---------- */

  /*
     Elegidos para lo que el deportista siente antes de competir:
     miedo a fallar, nervios, la tentación de medir su valor por el
     marcador. Van con su referencia para que el usuario pueda
     buscarlos completos en su Biblia.

     NOTA SOBRE EL TEXTO: las traducciones modernas (NVI, NTV, RVR1960)
     tienen derechos reservados; Reina-Valera 1909 y anteriores son de
     dominio público. Conviene verificar cada cita contra la versión
     que se quiera usar antes de publicar.
  */
  const VERSICULOS = [
    { texto: 'Esfuérzate y sé valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo dondequiera que vayas.',
      cita: 'Josué 1:9' },
    { texto: 'Todo lo puedo en Cristo que me fortalece.',
      cita: 'Filipenses 4:13' },
    { texto: 'Todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.',
      cita: 'Colosenses 3:23' },
    { texto: 'No te he dado espíritu de cobardía, sino de poder, de amor y de dominio propio.',
      cita: '2 Timoteo 1:7' },
    { texto: 'Jehová es mi fortaleza y mi escudo; en él confió mi corazón, y fui ayudado.',
      cita: 'Salmos 28:7' },
    { texto: 'Encomienda a Jehová tus obras, y tus pensamientos serán afirmados.',
      cita: 'Proverbios 16:3' },
    { texto: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo.',
      cita: 'Isaías 41:10' },
    { texto: 'Corramos con paciencia la carrera que tenemos por delante.',
      cita: 'Hebreos 12:1' },
    { texto: 'El corazón del hombre traza su camino, mas Jehová endereza sus pasos.',
      cita: 'Proverbios 16:9' },
    { texto: 'Los que esperan a Jehová tendrán nuevas fuerzas; correrán y no se cansarán.',
      cita: 'Isaías 40:31' }
  ];

  /*
     Uno por día, el mismo durante todo el día. Se elige por la fecha y
     no al azar: si cambiara en cada visita dejaría de ser "el versículo
     de hoy" y no daría tiempo de que se quede en la cabeza.
  */
  function versiculoDelDia(fecha) {
    const dia = fecha || new Date();
    const cuenta = Math.floor(
      Date.UTC(dia.getFullYear(), dia.getMonth(), dia.getDate()) / 86400000
    );
    return VERSICULOS[((cuenta % VERSICULOS.length) + VERSICULOS.length) % VERSICULOS.length];
  }

  /* ---------- 3. La oración guiada ---------- */

  /*
     Antes esto era un cronómetro de 30 segundos en blanco, que no
     ayuda a nadie que no sepa ya qué decir. Ahora son tres pasos con
     una intención cada uno. No son oraciones para repetir: son
     indicaciones para que el usuario ore con sus propias palabras.
  */
  const PASOS_ORACION = [
    { nombre: 'Agradece', segundos: 15,
      texto: 'Por poder competir hoy. Por tu cuerpo y por quien te trajo hasta aquí.' },
    { nombre: 'Suelta',   segundos: 15,
      texto: 'El resultado no está en tus manos. Déjalo ahí y respira.' },
    { nombre: 'Pide',     segundos: 15,
      texto: 'Calma para competir, fuerza para esforzarte y dominio propio cuando algo salga mal.' }
  ];

  /* ---------- 4. Reconocer el deporte escrito a mano ---------- */

  /**
   * Deja el texto comparable: sin mayúsculas, sin acentos y sin
   * signos. Así "Básquetbol", "basquetbol" y "BASQUET-BOL"
   * terminan siendo la misma cadena.
   */
  function normalizar(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Devuelve la entrada del catálogo que corresponde, o null. */
  function buscar(deporte) {
    const texto = normalizar(deporte);
    if (!texto) return null;

    for (let i = 0; i < DEPORTES.length; i++) {
      const entrada = DEPORTES[i];
      const coincide = entrada.alias.some(function (alias) {
        return texto.indexOf(alias) !== -1;
      });
      if (coincide) return entrada;
    }
    return null;
  }

  /** Las frases de un deporte, o una lista vacía si no está. */
  function frasesDe(deporte) {
    const entrada = buscar(deporte);
    return entrada ? entrada.frases.slice() : [];
  }

  return {
    buscar: buscar,
    frasesDe: frasesDe,
    normalizar: normalizar,
    deportes: DEPORTES,
    versiculoDelDia: versiculoDelDia,
    versiculos: VERSICULOS,
    pasosOracion: PASOS_ORACION
  };

})();
