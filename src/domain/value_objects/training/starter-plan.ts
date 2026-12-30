// Plan para quien empieza de cero: cuerpo entero, dos días que se alternan, con
// máquinas y mancuernas. Sin kilos: la primera vez los elige cada uno.

export interface StarterExercise {
  slug: string;
  name: string;
  sets: number;
  reps: [min: number, max: number];
  rest_sec: number;
  notes?: string;
}

export const STARTER_PLAN: { name: string; description: string; days: { name: string; exercises: StarterExercise[] }[] } = {
  name: "Cuerpo entero",
  description: "Dos días que se alternan, para dos o tres entrenos por semana. Elige un peso con el que te sobren un par de repeticiones.",
  days: [
    {
      name: "Día A",
      exercises: [
        { slug: "Goblet_Squat", name: "Sentadilla con mancuerna", sets: 3, reps: [8, 12], rest_sec: 120 },
        { slug: "Dumbbell_Bench_Press", name: "Press de banca con mancuernas", sets: 3, reps: [8, 12], rest_sec: 120 },
        { slug: "Seated_Cable_Rows", name: "Remo sentado en polea", sets: 3, reps: [8, 12], rest_sec: 90 },
        { slug: "Lying_Leg_Curls", name: "Curl femoral tumbado", sets: 3, reps: [10, 15], rest_sec: 90 },
        { slug: "Plank", name: "Plancha", sets: 3, reps: [20, 45], rest_sec: 60, notes: "Apunta segundos, no repeticiones." },
      ],
    },
    {
      name: "Día B",
      exercises: [
        { slug: "Leg_Press", name: "Prensa de piernas", sets: 3, reps: [10, 15], rest_sec: 120 },
        { slug: "Wide-Grip_Lat_Pulldown", name: "Jalón al pecho", sets: 3, reps: [8, 12], rest_sec: 90 },
        { slug: "Dumbbell_Shoulder_Press", name: "Press de hombro con mancuernas", sets: 3, reps: [8, 12], rest_sec: 90 },
        { slug: "Romanian_Deadlift", name: "Peso muerto rumano", sets: 3, reps: [8, 12], rest_sec: 120 },
        { slug: "Dead_Bug", name: "Mano y pie contrarios", sets: 3, reps: [10, 20], rest_sec: 60, notes: "Boca arriba, alternando lados." },
      ],
    },
  ],
};
