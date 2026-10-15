/**
 * Puente entre el catálogo curado antiguo (nombres en español, a los que apunta
 * el mapa de Hevy) y el catálogo actual de free-exercise-db (nombres en inglés).
 *
 * Vive aparte de catalog.json a propósito: el importador corre en el navegador y
 * cargar ahí las 873 entradas engordaría el bundle sin necesidad.
 * Generado desde el mapeo original; ampliar a mano si se añaden equivalencias.
 */
export const ES_TO_CATALOG: Record<string, string> = {
  // Cardio: no tienen foto, así que no salieron del mapeo por slug y se creaban
  // como ejercicios propios en cada importación.
  "Cinta de correr": "Running, Treadmill",
  "Bicicleta estática": "Bicycling, Stationary",
  "Elíptica": "Elliptical Trainer",
  "Remo ergómetro": "Rowing, Stationary",
  "Press banca": "Barbell Bench Press - Medium Grip",
  "Press banca inclinado": "Barbell Incline Bench Press - Medium Grip",
  "Press banca declinado": "Decline Barbell Bench Press",
  "Press mancuernas": "Dumbbell Bench Press",
  "Press mancuernas inclinado": "Incline Dumbbell Press",
  "Aperturas con mancuernas": "Dumbbell Flyes",
  "Cruces en polea": "Cable Crossover",
  "Press en máquina": "Machine Bench Press",
  "Fondos en paralelas": "Dips - Chest Version",
  "Flexiones": "Pushups",
  "Dominadas": "Pullups",
  "Dominadas supinas": "Chin-Up",
  "Jalón al pecho": "Wide-Grip Lat Pulldown",
  "Remo con barra": "Bent Over Barbell Row",
  "Remo con mancuerna": "One-Arm Dumbbell Row",
  "Remo en polea baja": "Seated Cable Rows",
  "Remo en máquina": "Leverage High Row",
  "Peso muerto": "Barbell Deadlift",
  "Peso muerto rumano": "Romanian Deadlift",
  "Pullover en polea": "Straight-Arm Pulldown",
  "Face pull": "Face Pull",
  "Press militar": "Standing Military Press",
  "Press hombro mancuernas": "Dumbbell Shoulder Press",
  "Elevaciones laterales": "Side Lateral Raise",
  "Elevaciones frontales": "Front Dumbbell Raise",
  "Pájaros (deltoides posterior)": "Reverse Flyes",
  "Press Arnold": "Arnold Dumbbell Press",
  "Encogimientos": "Dumbbell Shrug",
  "Curl con barra": "Barbell Curl",
  "Curl con mancuernas": "Dumbbell Bicep Curl",
  "Curl martillo": "Hammer Curls",
  "Curl predicador": "Preacher Curl",
  "Curl en polea": "Cable Hammer Curls - Rope Attachment",
  "Curl concentrado": "Concentration Curls",
  "Extensión de tríceps en polea": "Triceps Pushdown",
  "Press francés": "EZ-Bar Skullcrusher",
  "Patada de tríceps": "Tricep Dumbbell Kickback",
  "Fondos en banco": "Bench Dips",
  "Press cerrado": "Close-Grip Barbell Bench Press",
  "Sentadilla": "Barbell Squat",
  "Sentadilla frontal": "Front Barbell Squat",
  "Prensa de piernas": "Leg Press",
  "Extensión de cuádriceps": "Leg Extensions",
  "Curl femoral tumbado": "Lying Leg Curls",
  "Curl femoral sentado": "Seated Leg Curl",
  "Zancadas": "Dumbbell Lunges",
  "Búlgaras": "One Leg Barbell Squat",
  "Hip thrust": "Barbell Hip Thrust",
  "Peso muerto piernas rígidas": "Stiff-Legged Barbell Deadlift",
  "Elevación de gemelos de pie": "Standing Calf Raises",
  "Elevación de gemelos sentado": "Seated Calf Raise",
  "Sentadilla goblet": "Goblet Squat",
  "Abductores en máquina": "Thigh Abductor",
  "Plancha": "Plank",
  "Crunch abdominal": "Crunches",
  "Elevación de piernas colgado": "Hanging Leg Raise",
  "Rueda abdominal": "Ab Roller",
  "Crunch en polea": "Cable Crunch",
  "Russian twist": "Russian Twist",
  "Clean and press": "Clean and Press",
  "Kettlebell swing": "One-Arm Kettlebell Swings",
  "Comba": "Rope Jumping",
};

export function toCatalogName(name: string): string {
  return ES_TO_CATALOG[name] ?? name;
}
