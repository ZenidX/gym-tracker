/**
 * Plan de carrera de 12 sesiones por intervalos. Solo datos y su traducción a
 * pasos: el cronómetro no sabe nada del plan.
 */

export type Pace = "suave" | "medio" | "alto" | "descanso";

export type RunStep = {
  label: string;
  pace: Pace;
  /** null: sin tiempo fijo, se avanza a mano (tramos medidos en metros). */
  seconds: number | null;
  /** El tiempo de este paso es la marca del test. */
  isTest?: boolean;
};

export const PACE_HINT: Record<Pace, string> = {
  suave: "Esfuerzo 5-6 de 10",
  medio: "Esfuerzo 6-8 de 10",
  alto: "Esfuerzo 8-10 de 10",
  descanso: "Recupera el aire",
};

type Work = { label: string; pace: Pace; seconds: number | null };

const easy = (seconds: number): RunStep => ({ label: "Trota suave o camina", pace: "suave", seconds });
const steady = (seconds: number): RunStep => ({ label: "Ritmo medio, seguido", pace: "medio", seconds });

/** `times` repeticiones de trabajo, cada una con su recuperación. */
const repeat = (times: number, work: Work, recovery: number): RunStep[] =>
  Array.from({ length: times }, (_, i) => [
    { ...work, label: `${work.label} · ${i + 1} de ${times}` },
    easy(recovery),
  ]).flat();

const medium = (seconds: number): Work => ({ label: "Ritmo medio", pace: "medio", seconds });
const fast: Work = { label: "Ritmo alto", pace: "alto", seconds: 30 };
const strides: Work = { label: "40 metros, de menos a más", pace: "alto", seconds: null };

export type RunDay = { day: number; summary: string; main: RunStep[] };

export const RUN_PLAN: RunDay[] = [
  { summary: "3 × (1 min medio + 3 min suave) + 4 min medio", main: [...repeat(3, medium(60), 180), steady(240)] },
  { summary: "4 × (30 s alto + 2 min suave) + 4 min medio", main: [...repeat(4, fast, 120), steady(240)] },
  { summary: "4 × (40 m progresivos + 2 min suave) + 6 min medio", main: [...repeat(4, strides, 120), steady(360)] },
  { summary: "4 × (1 min medio + 3 min suave) + 4 min medio", main: [...repeat(4, medium(60), 180), steady(240)] },
  { summary: "6 × (30 s alto + 2 min suave) + 4 min medio", main: [...repeat(6, fast, 120), steady(240)] },
  { summary: "6 × (40 m progresivos + 2 min suave) + 6 min medio", main: [...repeat(6, strides, 120), steady(360)] },
  { summary: "4 × (1 min 30 s medio + 3 min suave) + 4 min medio", main: [...repeat(4, medium(90), 180), steady(240)] },
  { summary: "8 × (30 s alto + 2 min suave) + 4 min medio", main: [...repeat(8, fast, 120), steady(240)] },
  { summary: "8 × (40 m progresivos + 2 min suave) + 6 min medio", main: [...repeat(8, strides, 120), steady(360)] },
  { summary: "5 × (1 min 30 s medio + 3 min suave) + 4 min medio", main: [...repeat(5, medium(90), 180), steady(240)] },
  { summary: "6 × (30 s alto + 2 min suave)", main: repeat(6, fast, 120) },
  {
    summary: "Test de 1.000 metros",
    main: [
      { label: "Descansa antes del test", pace: "descanso", seconds: 270 },
      { label: "Test: 1.000 metros", pace: "alto", seconds: null, isTest: true },
      { label: "Camina", pace: "descanso", seconds: 300 },
    ],
  },
].map((d, i) => ({ day: i + 1, summary: d.summary, main: d.main as RunStep[] }));

export const WARMUP_JOG: RunStep = { label: "Calentamiento: trota suave", pace: "suave", seconds: 480 };
export const COOLDOWN_JOG: RunStep = { label: "Vuelta a la calma: trota suave", pace: "suave", seconds: 300 };

export function stepsFor(day: RunDay, withWarmup: boolean): RunStep[] {
  return withWarmup ? [WARMUP_JOG, ...day.main, COOLDOWN_JOG] : day.main;
}

/** Duración prevista; los tramos por metros cuentan una estimación. */
export function plannedSeconds(steps: RunStep[]): number {
  return steps.reduce((acc, s) => acc + (s.seconds ?? (s.isTest ? 300 : 12)), 0);
}

export type Drill = { text: string; url: string };

export const WARMUP_DRILLS: Drill[] = [
  { text: "Movilidad articular", url: "https://www.youtube.com/watch?v=Rm2VO5N1VY8" },
  { text: "Zancada atrás con subida a banco · 2 × 10 por pierna", url: "https://youtu.be/0FyYlVhbcuE" },
  { text: "Sentadilla búlgara con salto · 2 × 10 por pierna", url: "https://www.youtube.com/watch?v=L4e2fF8CK2k" },
  { text: "Sentadilla con salto a una pierna · 2 × 10 por pierna", url: "https://www.youtube.com/watch?v=0KGwLtPqVMs" },
  { text: "Skipping 30 s + 20 m en progresión · 2 series", url: "https://youtu.be/pbgo-yB70A4" },
  { text: "Talones atrás 30 s + 20 m en progresión · 2 series", url: "https://youtu.be/pbgo-yB70A4" },
];

export const STRETCHES: Drill[] = [
  { text: "Cuádriceps de pie", url: "https://www.youtube.com/watch?v=uHNwwdDN-Og" },
  { text: "Isquiotibiales", url: "https://www.youtube.com/watch?v=1lfHXEtJ1mQ" },
  { text: "Glúteo", url: "https://www.youtube.com/watch?v=_V6_yMbBQlE" },
  { text: "Psoas ilíaco", url: "https://www.youtube.com/watch?v=_V6_yMbBQlE" },
  { text: "Gemelos", url: "https://www.youtube.com/watch?v=_YorjGuqbzA" },
  { text: "Sóleo", url: "https://www.youtube.com/watch?v=aMGhRmvvf1M" },
];
