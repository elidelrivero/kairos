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
        'Hoy compito contra mi serie anterior.',
        'La forma primero; el peso después.',
        'Una repetición más de la que creía poder.',
        'Descansar también es entrenar.'
      ]
    }
  ];

  /* ---------- 2. Reconocer el deporte escrito a mano ---------- */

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
    deportes: DEPORTES
  };

})();
