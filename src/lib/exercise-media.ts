/**
 * Ilustraciones e instrucciones del catálogo.
 *
 * Las fotos vienen de free-exercise-db (https://github.com/yuhonas/free-exercise-db),
 * publicado bajo Unlicense (dominio público). Están descargadas en
 * `public/media/ejercicios/<slug>/{0,1}.jpg` — 0 es la posición inicial y 1 la
 * final — para no depender de GitHub en runtime. Van bajo /media y no bajo
 * /ejercicios para no solapar con la ruta de las fichas.
 *
 * Las instrucciones NO son las del dataset (están en inglés y son verbosas): son
 * propias, en español, centradas en los puntos que se fallan.
 */

export type ExerciseMedia = { slug: string; cues: string[] };

export const EXERCISE_MEDIA: Record<string, ExerciseMedia> = {
  // Pecho
  "Press banca": {
    slug: "Barbell_Bench_Press_-_Medium_Grip",
    cues: [
      "Omóplatos retraídos y apoyados en el banco durante toda la serie.",
      "Baja la barra a la línea del pecho, con los codos a unos 45° del torso.",
      "Pies firmes en el suelo; el culo no se despega del banco.",
    ],
  },
  "Press banca inclinado": {
    slug: "Barbell_Incline_Bench_Press_-_Medium_Grip",
    cues: [
      "Inclinación de 30-45°: por encima el hombro se lleva casi todo el trabajo.",
      "La barra baja a la clavícula, no al esternón.",
      "Sube sin rebotar y sin perder la retracción escapular.",
    ],
  },
  "Press banca declinado": {
    slug: "Decline_Barbell_Bench_Press",
    cues: [
      "Asegura las piernas antes de descargar la barra.",
      "Recorrido corto hacia la parte baja del pecho.",
      "Pide ayuda para sacar y devolver la barra: la posición es incómoda.",
    ],
  },
  "Press mancuernas": {
    slug: "Dumbbell_Bench_Press",
    cues: [
      "Sube las mancuernas con las rodillas y túmbate con ellas ya en posición.",
      "Baja hasta que los codos queden a la altura del torso; no fuerces más.",
      "Arriba no choques las mancuernas: mantén tensión.",
    ],
  },
  "Press mancuernas inclinado": {
    slug: "Incline_Dumbbell_Press",
    cues: [
      "Banco a 30°; muñecas alineadas con el antebrazo.",
      "Trayectoria ligeramente convergente al subir.",
      "Controla la bajada: aquí es donde crece el pecho.",
    ],
  },
  "Aperturas con mancuernas": {
    slug: "Dumbbell_Flyes",
    cues: [
      "Codos ligeramente flexionados y fijos: es una apertura, no un press.",
      "Abre hasta sentir el estiramiento, sin llevar los codos por debajo del banco.",
      "Peso moderado: el hombro está en posición vulnerable.",
    ],
  },
  "Cruces en polea": {
    slug: "Cable_Crossover",
    cues: [
      "Un pie adelantado y torso ligeramente inclinado.",
      "Junta las manos por delante del abdomen, cruzando un poco.",
      "Mantén el pecho abierto; el movimiento sale del hombro, no del codo.",
    ],
  },
  "Press en máquina": {
    slug: "Machine_Bench_Press",
    cues: [
      "Ajusta el asiento para que las asas queden a la altura del pecho.",
      "Espalda pegada al respaldo todo el recorrido.",
      "No bloquees los codos de golpe al final.",
    ],
  },
  "Fondos en paralelas": {
    slug: "Dips_-_Chest_Version",
    cues: [
      "Inclina el torso hacia delante para cargar el pecho (vertical carga el tríceps).",
      "Baja hasta que el hombro quede a la altura del codo, no más.",
      "Si te sobra fuerza, añade lastre antes que repeticiones infinitas.",
    ],
  },
  Flexiones: {
    slug: "Pushups",
    cues: [
      "Cuerpo en línea recta: glúteo y abdomen apretados.",
      "Manos algo más anchas que los hombros, codos a 45°.",
      "Pecho al suelo en cada repetición.",
    ],
  },

  // Espalda
  Dominadas: {
    slug: "Pullups",
    cues: [
      "Arranca desde muerto, con los omóplatos deprimidos.",
      "Lleva el pecho a la barra, no la barbilla por encima a toda costa.",
      "Baja controlado hasta extender del todo.",
    ],
  },
  "Dominadas supinas": {
    slug: "Chin-Up",
    cues: [
      "Agarre supino a la anchura de los hombros: más bíceps que la dominada normal.",
      "Codos hacia abajo y atrás, pegados al torso.",
      "Evita balancearte para completar la repetición.",
    ],
  },
  "Jalón al pecho": {
    slug: "Wide-Grip_Lat_Pulldown",
    cues: [
      "Torso casi vertical, con una ligera inclinación atrás.",
      "Tira con los codos hacia las costillas, no con las manos.",
      "La barra baja a la clavícula; nunca por detrás de la nuca.",
    ],
  },
  "Remo con barra": {
    slug: "Bent_Over_Barbell_Row",
    cues: [
      "Cadera atrás y espalda neutra: torso a unos 45°.",
      "Lleva la barra al ombligo, apretando los omóplatos.",
      "Si necesitas balancearte, has puesto demasiado peso.",
    ],
  },
  "Remo con mancuerna": {
    slug: "One-Arm_Dumbbell_Row",
    cues: [
      "Apoya rodilla y mano en el banco, espalda plana.",
      "Tira del codo hacia la cadera, sin rotar el torso.",
      "Estira del todo abajo para trabajar el rango completo.",
    ],
  },
  "Remo en polea baja": {
    slug: "Seated_Cable_Rows",
    cues: [
      "Rodillas algo flexionadas y pecho alto.",
      "Tira al abdomen y aprieta un segundo al final.",
      "No uses la lumbar como palanca: el torso se mueve poco.",
    ],
  },
  "Remo en máquina": {
    slug: "Leverage_High_Row",
    cues: [
      "Pecho apoyado en el respaldo, sin despegarlo.",
      "Codos abiertos si buscas dorsal alto, cerrados si buscas dorsal ancho.",
      "Controla la vuelta; no dejes que el peso tire de ti.",
    ],
  },
  "Peso muerto": {
    slug: "Barbell_Deadlift",
    cues: [
      "Barra pegada a la espinilla, espalda neutra y pecho alto antes de tirar.",
      "Empuja el suelo con los pies; la barra sube rozando las piernas.",
      "Bloquea con glúteo, sin hiperextender la lumbar.",
    ],
  },
  "Peso muerto rumano": {
    slug: "Romanian_Deadlift",
    cues: [
      "Rodillas casi fijas: el movimiento es de cadera hacia atrás.",
      "Baja hasta notar el estiramiento del femoral, no más.",
      "Espalda neutra siempre; si se redondea, para la serie.",
    ],
  },
  "Pullover en polea": {
    slug: "Straight-Arm_Pulldown",
    cues: [
      "Brazos casi rectos todo el recorrido.",
      "Lleva la barra a los muslos con el dorsal, sin flexionar los codos.",
      "Torso ligeramente inclinado y firme.",
    ],
  },
  "Face pull": {
    slug: "Face_Pull",
    cues: [
      "Polea a la altura de la cara.",
      "Tira hacia la frente separando las manos, codos altos.",
      "Peso ligero: es trabajo de deltoides posterior y salud del hombro.",
    ],
  },

  // Hombro
  "Press militar": {
    slug: "Standing_Military_Press",
    cues: [
      "Abdomen y glúteo apretados: sin arquear la lumbar.",
      "La barra pasa cerca de la cara; mete la cabeza al final.",
      "Bloquea arriba con la barra sobre la mitad del pie.",
    ],
  },
  "Press hombro mancuernas": {
    slug: "Dumbbell_Shoulder_Press",
    cues: [
      "Codos ligeramente adelantados, no en línea con las orejas.",
      "Baja hasta que la mancuerna quede a la altura de la barbilla.",
      "Respaldo casi vertical si buscas hombro puro.",
    ],
  },
  "Elevaciones laterales": {
    slug: "Side_Lateral_Raise",
    cues: [
      "Sube hasta la altura del hombro, no más.",
      "Codo por delante de la muñeca; imagina que viertes agua.",
      "Poco peso y bajada lenta: el impulso aquí no sirve de nada.",
    ],
  },
  "Elevaciones frontales": {
    slug: "Front_Dumbbell_Raise",
    cues: [
      "Sube hasta la altura de los ojos con el codo semiflexionado.",
      "Sin balanceo de cadera.",
      "Alterna brazos si te cuesta mantener la técnica.",
    ],
  },
  "Pájaros (deltoides posterior)": {
    slug: "Reverse_Flyes",
    cues: [
      "Torso inclinado hacia delante, espalda plana.",
      "Abre con los codos, sin juntar los omóplatos (eso es remo).",
      "Rango corto y controlado.",
    ],
  },
  "Press Arnold": {
    slug: "Arnold_Dumbbell_Press",
    cues: [
      "Empieza con las palmas mirándote y rota al subir.",
      "La rotación es progresiva, no un giro brusco arriba.",
      "Menos peso que en un press normal.",
    ],
  },
  Encogimientos: {
    slug: "Dumbbell_Shrug",
    cues: [
      "Sube los hombros rectos hacia las orejas; no los rotes.",
      "Aprieta un segundo arriba.",
      "Brazos relajados: solo sujetan el peso.",
    ],
  },

  // Bíceps
  "Curl con barra": {
    slug: "Barbell_Curl",
    cues: [
      "Codos pegados al torso y fijos.",
      "Sube hasta contraer del todo, sin llevar los codos adelante.",
      "Baja controlado hasta extender el brazo.",
    ],
  },
  "Curl con mancuernas": {
    slug: "Dumbbell_Bicep_Curl",
    cues: [
      "Supina la muñeca al subir para acabar de contraer.",
      "Sin balanceo del torso.",
      "Alterna o simultáneo, pero con el mismo tempo en los dos brazos.",
    ],
  },
  "Curl martillo": {
    slug: "Hammer_Curls",
    cues: [
      "Agarre neutro (pulgares arriba) todo el recorrido.",
      "Trabaja braquial y antebrazo: suele admitir algo más de peso.",
      "Codos quietos.",
    ],
  },
  "Curl predicador": {
    slug: "Preacher_Curl",
    cues: [
      "Axilas apoyadas en el pupitre.",
      "No extiendas de golpe abajo: la tensión en el codo es alta.",
      "Rango completo con peso moderado.",
    ],
  },
  "Curl en polea": {
    slug: "Cable_Hammer_Curls_-_Rope_Attachment",
    cues: [
      "La polea mantiene tensión constante, aprovéchala.",
      "Separa las manos al final del recorrido con la cuerda.",
      "Codos fijos junto al cuerpo.",
    ],
  },
  "Curl concentrado": {
    slug: "Concentration_Curls",
    cues: [
      "Codo apoyado en la cara interna del muslo.",
      "Sube lento y aprieta arriba.",
      "Es de aislamiento: peso bajo, técnica limpia.",
    ],
  },

  // Tríceps
  "Extensión de tríceps en polea": {
    slug: "Triceps_Pushdown",
    cues: [
      "Codos pegados al torso, quietos.",
      "Extiende del todo y aprieta abajo.",
      "El torso no acompaña el movimiento.",
    ],
  },
  "Press francés": {
    slug: "EZ-Bar_Skullcrusher",
    cues: [
      "Baja la barra hacia la frente o algo por detrás de la cabeza.",
      "Brazos fijos: solo se mueve el antebrazo.",
      "Barra Z para evitar molestias de muñeca.",
    ],
  },
  "Patada de tríceps": {
    slug: "Tricep_Dumbbell_Kickback",
    cues: [
      "Brazo pegado al torso y paralelo al suelo.",
      "Extiende hasta bloquear y aprieta.",
      "Peso bajo: cualquier balanceo anula el ejercicio.",
    ],
  },
  "Fondos en banco": {
    slug: "Bench_Dips",
    cues: [
      "Manos al borde del banco, dedos hacia delante.",
      "Baja hasta 90° de codo; más abajo castiga el hombro.",
      "Acerca los pies para hacerlo más fácil.",
    ],
  },
  "Press cerrado": {
    slug: "Close-Grip_Barbell_Bench_Press",
    cues: [
      "Manos a la anchura de los hombros, no más juntas.",
      "Codos cerca del torso al bajar.",
      "Baja al esternón bajo.",
    ],
  },

  // Pierna
  Sentadilla: {
    slug: "Barbell_Squat",
    cues: [
      "Pies a la anchura de los hombros, punteras algo abiertas.",
      "Rodillas siguiendo la dirección de los pies; cadera y rodilla bajan a la vez.",
      "Baja al menos hasta que el muslo quede paralelo, con la espalda neutra.",
    ],
  },
  "Sentadilla frontal": {
    slug: "Front_Barbell_Squat",
    cues: [
      "Codos altos: si caen, la barra se va adelante.",
      "Torso más vertical que en la sentadilla trasera.",
      "Exige movilidad de muñeca y tobillo; empieza ligero.",
    ],
  },
  "Prensa de piernas": {
    slug: "Leg_Press",
    cues: [
      "Lumbar pegada al respaldo: no bajes tanto que se despegue.",
      "Pies altos carga glúteo y femoral; bajos, cuádriceps.",
      "No bloquees las rodillas arriba.",
    ],
  },
  "Extensión de cuádriceps": {
    slug: "Leg_Extensions",
    cues: [
      "Eje de la máquina alineado con la rodilla.",
      "Aprieta arriba un segundo.",
      "Bajada controlada, sin dejar caer el peso.",
    ],
  },
  "Curl femoral tumbado": {
    slug: "Lying_Leg_Curls",
    cues: [
      "Cadera pegada al banco todo el recorrido.",
      "Sube hasta contraer el femoral del todo.",
      "Sin dar tirones con la cadera.",
    ],
  },
  "Curl femoral sentado": {
    slug: "Seated_Leg_Curl",
    cues: [
      "Ajusta el rodillo por encima del tobillo.",
      "Mayor estiramiento que la versión tumbada: aprovéchalo.",
      "Espalda apoyada, sin despegarse.",
    ],
  },
  Zancadas: {
    slug: "Dumbbell_Lunges",
    cues: [
      "Paso largo para cargar glúteo, corto para cuádriceps.",
      "Rodilla trasera casi al suelo, torso erguido.",
      "Empuja con el talón de la pierna adelantada.",
    ],
  },
  Búlgaras: {
    slug: "One_Leg_Barbell_Squat",
    cues: [
      "Pie trasero elevado en banco; el peso va en la pierna delantera.",
      "Distancia suficiente para que la rodilla no se adelante en exceso.",
      "Empieza sin peso: el equilibrio ya es parte del ejercicio.",
    ],
  },
  "Hip thrust": {
    slug: "Barbell_Hip_Thrust",
    cues: [
      "Borde del banco a la altura de los omóplatos.",
      "Barbilla al pecho y costillas cerradas: sube con glúteo, no con lumbar.",
      "Aprieta arriba hasta que el torso quede paralelo al suelo.",
    ],
  },
  "Peso muerto piernas rígidas": {
    slug: "Stiff-Legged_Barbell_Deadlift",
    cues: [
      "Rodillas casi extendidas, cadera atrás.",
      "Barra pegada a las piernas todo el recorrido.",
      "Rango hasta donde llegue tu flexibilidad sin curvar la espalda.",
    ],
  },
  "Elevación de gemelos de pie": {
    slug: "Standing_Calf_Raises",
    cues: [
      "Rango completo: estira abajo y sube hasta la punta del pie.",
      "Pausa arriba y abajo; nada de rebotes.",
      "Rodillas extendidas trabaja gemelo.",
    ],
  },
  "Elevación de gemelos sentado": {
    slug: "Seated_Calf_Raise",
    cues: [
      "Con la rodilla flexionada trabaja el sóleo.",
      "Rango completo y tempo lento.",
      "Admite series largas: 12-20 repeticiones.",
    ],
  },
  "Sentadilla goblet": {
    slug: "Goblet_Squat",
    cues: [
      "Mancuerna o kettlebell pegada al pecho.",
      "El contrapeso te ayuda a mantener el torso vertical.",
      "Buen ejercicio para aprender el patrón de sentadilla.",
    ],
  },
  "Abductores en máquina": {
    slug: "Thigh_Abductor",
    cues: [
      "Torso ligeramente inclinado adelante para incidir en el glúteo medio.",
      "Abre controlado y aguanta un segundo.",
      "Vuelta lenta, sin dejar chocar las placas.",
    ],
  },

  // Core
  Plancha: {
    slug: "Plank",
    cues: [
      "Codos bajo los hombros, cuerpo en línea recta.",
      "Aprieta glúteo y abdomen; la cadera ni sube ni cae.",
      "Mejor 30 s bien hechos que 2 minutos con la lumbar hundida.",
    ],
  },
  "Crunch abdominal": {
    slug: "Crunches",
    cues: [
      "Despega solo los omóplatos; la lumbar no se levanta.",
      "Manos sueltas junto a la cabeza, sin tirar del cuello.",
      "Exhala al subir.",
    ],
  },
  "Elevación de piernas colgado": {
    slug: "Hanging_Leg_Raise",
    cues: [
      "Evita el balanceo: si te columpias, empieza con rodillas flexionadas.",
      "Retroversión de pelvis al final: es lo que trabaja el abdomen.",
      "Bajada controlada.",
    ],
  },
  "Rueda abdominal": {
    slug: "Ab_Roller",
    cues: [
      "Empieza de rodillas y con recorrido corto.",
      "Lumbar sin arquearse en ningún momento.",
      "Vuelve tirando con el abdomen, no con los brazos.",
    ],
  },
  "Crunch en polea": {
    slug: "Cable_Crunch",
    cues: [
      "De rodillas, cuerda a los lados de la cabeza.",
      "Flexiona la columna llevando los codos a los muslos.",
      "La cadera queda fija: no es un movimiento de cadera.",
    ],
  },
  "Russian twist": {
    slug: "Russian_Twist",
    cues: [
      "Rota el torso, no solo los brazos.",
      "Espalda recta y pecho alto.",
      "Pies en el suelo si te cuesta mantener la posición.",
    ],
  },

  // Cuerpo completo / cardio
  "Clean and press": {
    slug: "Clean_and_Press",
    cues: [
      "Es un movimiento técnico: aprende la cargada antes de añadir peso.",
      "Cadera explosiva; los brazos solo guían la barra.",
      "Recibe con las rodillas flexionadas.",
    ],
  },
  "Kettlebell swing": {
    slug: "One-Arm_Kettlebell_Swings",
    cues: [
      "Bisagra de cadera, no sentadilla.",
      "La kettlebell sube por el impulso de la cadera, no de los hombros.",
      "Aprieta glúteo arriba; brazos relajados.",
    ],
  },
  Comba: {
    slug: "Rope_Jumping",
    cues: [
      "Saltos bajos, del antepié.",
      "Muñecas hacen girar la cuerda; los brazos casi no se mueven.",
      "Sirve como calentamiento o como cardio en intervalos.",
    ],
  },
};

/**
 * Índice por slug: desde que el catálogo es free-exercise-db entero (873, nombres
 * en inglés), la clave real es el slug. Las claves en español de arriba son
 * históricas — se conservan porque el importador de Hevy mapea a ellas.
 */
export const CUES_BY_SLUG: Record<string, string[]> = Object.fromEntries(
  Object.values(EXERCISE_MEDIA).map((m) => [m.slug, m.cues]),
);

/**
 * Alias de búsqueda en español. El catálogo está en inglés, así que sin esto
 * buscar "sentadilla" no encuentra "Barbell Squat" — y "Pec Deck" no encuentra
 * "Butterfly", que es como lo llama el dataset.
 */
export const ALIASES_BY_SLUG: Record<string, string[]> = Object.fromEntries(
  Object.entries(EXERCISE_MEDIA).map(([es, m]) => [m.slug, [es]]),
);

/** Alias extra para nombres que no venían del catálogo curado. */
const EXTRA_ALIASES: Record<string, string[]> = {
  Butterfly: ["Pec deck", "Contractora de pecho"],
  Hyperextensions_Back_Extensions: ["Hiperextensiones", "Lumbares", "Extensiones de espalda"],
  Reverse_Hyperextension: ["Hiperextensión inversa"],
  Calf_Press_On_The_Leg_Press_Machine: ["Gemelo en prensa"],
  Thigh_Adductor: ["Aductores en máquina"],
  Cable_Wrist_Curl: ["Curl de muñeca", "Antebrazo"],
  Seated_Palm_Up_Barbell_Wrist_Curl: ["Curl de muñeca con barra"],
  Reverse_Barbell_Curl: ["Curl inverso"],
  Pull_Through: ["Pull through", "Glúteo en polea"],
  Cable_Hip_Adduction: ["Aductor en polea"],
  Standing_Cable_Wood_Chop: ["Leñador", "Woodchopper"],
  Barbell_Glute_Bridge: ["Puente de glúteo"],
  Machine_Bicep_Curl: ["Curl en máquina"],
  Smith_Machine_Bench_Press: ["Press banca en multipower"],
  Smith_Machine_Squat: ["Sentadilla en multipower"],
  Bodyweight_Squat: ["Sentadilla sin peso", "Air squat"],
  Freehand_Jump_Squat: ["Sentadilla con salto"],
  Mountain_Climbers: ["Escaladores"],
  Rope_Climb: ["Cuerda"],
  Superman: ["Superman", "Lumbar en suelo"],
  Side_Bridge: ["Plancha lateral"],
};

for (const [slug, list] of Object.entries(EXTRA_ALIASES)) {
  ALIASES_BY_SLUG[slug] = [...(ALIASES_BY_SLUG[slug] ?? []), ...list];
}

export function aliasesForSlug(slug: string | null | undefined): string[] {
  if (!slug) return [];
  return ALIASES_BY_SLUG[slug] ?? [];
}

export function cuesForSlug(slug: string | null | undefined): string[] {
  if (!slug) return [];
  return CUES_BY_SLUG[slug] ?? [];
}

/** Todas las entradas del dataset traen exactamente dos fotos: inicio y final. */
export function imagesForSlug(slug: string | null | undefined): string[] {
  if (!slug) return [];
  return [`/media/ejercicios/${slug}/0.jpg`, `/media/ejercicios/${slug}/1.jpg`];
}

export function mediaFor(name: string): ExerciseMedia | null {
  return EXERCISE_MEDIA[name] ?? null;
}

/** Compat: lookup por nombre español del catálogo curado antiguo. */
export function imagesFor(name: string): string[] {
  const m = mediaFor(name);
  return m ? imagesForSlug(m.slug) : [];
}
