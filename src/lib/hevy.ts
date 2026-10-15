/**
 * Importación desde Hevy.
 *
 * El export de Hevy (Perfil → Settings → Export Data, desde la web o la app) es
 * un CSV con una fila por serie:
 *
 *   title,start_time,end_time,description,exercise_title,superset_id,
 *   exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe
 *
 * Las fechas vienen como "22 Dec 2025, 08:00" (meses en inglés). Se acepta
 * también ISO por si cambian el formato.
 */

export type HevyRow = Record<string, string>;

export type ParsedSet = {
  reps: number;
  weight: number;
  rpe: number | null;
  warmup: boolean;
  distanceKm: number | null;
  durationSec: number | null;
};

export type ParsedExercise = {
  hevyName: string;
  /** Nombre del catálogo si se reconoce; si no, el de Hevy tal cual. */
  name: string;
  matched: boolean;
  notes: string;
  sets: ParsedSet[];
};

export type ParsedWorkout = {
  title: string;
  startedAt: string;
  finishedAt: string | null;
  durationSec: number;
  notes: string;
  exercises: ParsedExercise[];
};

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

/** Parser CSV con comillas dobles y saltos de línea dentro de campo. */
export function parseCSV(text: string): HevyRow[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const src = text.replace(/^﻿/, "").replace(/\r\n/g, "\n");

  for (let i = 0; i < src.length; i++) {
    const c = src[i];

    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
      continue;
    }

    if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim() !== ""));
  if (!header) return [];

  const keys = header.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

/**
 * Hevy exporta el mes en el idioma de la app, así que el CSV de una cuenta en
 * español trae `ene`/`abr`/`ago`/`dic` — y con solo los ingleses se descartaba
 * media exportación en silencio. Se indexa por las tres primeras letras, donde
 * los dos idiomas coinciden sin ambigüedad (mar, may, jun, jul, oct, nov).
 */
const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  // español
  ene: 0, abr: 3, ago: 7, set: 8, dic: 11,
  // catalán
  gen: 0, mai: 4, des: 11,
};

export function parseHevyDate(value: string): Date | null {
  if (!value) return null;

  // "22 Dec 2025, 08:00"
  const m = value.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4}),?\s*(\d{1,2}):(\d{2})/);
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (month !== undefined) {
      return new Date(Number(m[3]), month, Number(m[1]), Number(m[4]), Number(m[5]));
    }
  }

  const iso = new Date(value);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

/* ------------------------------------------------------------------ */
/* Nombres                                                             */
/* ------------------------------------------------------------------ */

/**
 * Equivalencias Hevy → catálogo en español. Hevy nombra como
 * "Bench Press (Barbell)"; lo que no esté aquí se importa con su nombre
 * original como ejercicio propio, así no se pierde nada.
 */
export const HEVY_NAMES: Record<string, string> = {
  "bench press (barbell)": "Press banca",
  "incline bench press (barbell)": "Press banca inclinado",
  "decline bench press (barbell)": "Press banca declinado",
  "bench press (dumbbell)": "Press mancuernas",
  "incline bench press (dumbbell)": "Press mancuernas inclinado",
  "chest fly (dumbbell)": "Aperturas con mancuernas",
  "chest fly": "Aperturas con mancuernas",
  "cable fly crossovers": "Cruces en polea",
  "chest press (machine)": "Press en máquina",
  "triceps dip": "Fondos en paralelas",
  "chest dip": "Fondos en paralelas",
  "push up": "Flexiones",

  "pull up": "Dominadas",
  "chin up": "Dominadas supinas",
  "lat pulldown (cable)": "Jalón al pecho",
  "lat pulldown (machine)": "Jalón al pecho",
  "bent over row (barbell)": "Remo con barra",
  "bent over row (dumbbell)": "Remo con mancuerna",
  "seated row (cable)": "Remo en polea baja",
  "seated cable row - v grip (cable)": "Remo en polea baja",
  "seated row (machine)": "Remo en máquina",
  deadlift: "Peso muerto",
  "deadlift (barbell)": "Peso muerto",
  "romanian deadlift (barbell)": "Peso muerto rumano",
  "romanian deadlift (dumbbell)": "Peso muerto rumano",
  "straight arm lat pulldown (cable)": "Pullover en polea",
  "face pull (cable)": "Face pull",
  "face pull": "Face pull",

  "overhead press (barbell)": "Press militar",
  "shoulder press (dumbbell)": "Press hombro mancuernas",
  "shoulder press (machine)": "Press hombro mancuernas",
  "lateral raise (dumbbell)": "Elevaciones laterales",
  "lateral raise (cable)": "Elevaciones laterales",
  "lateral raise (machine)": "Elevaciones laterales",
  "front raise (dumbbell)": "Elevaciones frontales",
  "rear delt reverse fly (dumbbell)": "Pájaros (deltoides posterior)",
  "rear delt reverse fly (machine)": "Pájaros (deltoides posterior)",
  "arnold press (dumbbell)": "Press Arnold",
  "shrug (dumbbell)": "Encogimientos",
  "shrug (barbell)": "Encogimientos",

  "bicep curl (barbell)": "Curl con barra",
  "bicep curl (dumbbell)": "Curl con mancuernas",
  "hammer curl (dumbbell)": "Curl martillo",
  "preacher curl (barbell)": "Curl predicador",
  "preacher curl (dumbbell)": "Curl predicador",
  "bicep curl (cable)": "Curl en polea",
  "concentration curl": "Curl concentrado",

  "triceps pushdown (cable)": "Extensión de tríceps en polea",
  "triceps rope pushdown": "Extensión de tríceps en polea",
  "skullcrusher (barbell)": "Press francés",
  "skullcrusher (dumbbell)": "Press francés",
  "triceps kickback (dumbbell)": "Patada de tríceps",
  "bench dip": "Fondos en banco",
  "bench press - close grip (barbell)": "Press cerrado",

  "squat (barbell)": "Sentadilla",
  "front squat (barbell)": "Sentadilla frontal",
  "leg press (machine)": "Prensa de piernas",
  "leg press horizontal (machine)": "Prensa de piernas",
  "leg extension (machine)": "Extensión de cuádriceps",
  "lying leg curl (machine)": "Curl femoral tumbado",
  "seated leg curl (machine)": "Curl femoral sentado",
  "lunge (dumbbell)": "Zancadas",
  "walking lunge (dumbbell)": "Zancadas",
  "bulgarian split squat": "Búlgaras",
  "hip thrust (barbell)": "Hip thrust",
  "stiff leg deadlift (barbell)": "Peso muerto piernas rígidas",
  "standing calf raise (machine)": "Elevación de gemelos de pie",
  "standing calf raise (dumbbell)": "Elevación de gemelos de pie",
  "seated calf raise (machine)": "Elevación de gemelos sentado",
  "goblet squat (kettlebell)": "Sentadilla goblet",
  "goblet squat (dumbbell)": "Sentadilla goblet",
  "hip abduction (machine)": "Abductores en máquina",

  plank: "Plancha",
  crunch: "Crunch abdominal",
  "hanging leg raise": "Elevación de piernas colgado",
  "ab wheel": "Rueda abdominal",
  "cable crunch": "Crunch en polea",
  "russian twist": "Russian twist",

  "kettlebell swing": "Kettlebell swing",
  "jump rope": "Comba",
  treadmill: "Cinta de correr",
  running: "Cinta de correr",
  cycling: "Bicicleta estática",
  "stationary bike": "Bicicleta estática",
  elliptical: "Elíptica",
  "rowing machine": "Remo ergómetro",
};

/**
 * Nombres que el catálogo tiene tal cual (o casi) y que el mapa de arriba no
 * cubría; salieron de la exportación real de Xavi. Aquí el valor es el nombre
 * EXACTO del catálogo, no el español del catálogo curado antiguo, así que no
 * pasan por el puente ES→catálogo.
 */
export const HEVY_DIRECT: Record<string, string> = {
  "standing military press": "Standing Military Press",
  "full squat": "Barbell Full Squat",
  "incline chest fly": "Incline Dumbbell Flyes",
  "pullover": "Bent-Arm Dumbbell Pullover",
  "side plank": "Side Bridge",
  "dead bug": "Dead Bug",
  "landmine 180": "Landmine 180's",
  "back extension": "Hyperextensions (Back Extensions)",
  "hack squat": "Hack Squat",
};

export function matchExerciseName(hevyName: string): string | null {
  const key = hevyName.trim().toLowerCase();
  // "Bench Press (Barbell)" → prueba también sin el paréntesis del material
  const bare = key.replace(/\s*\([^)]*\)\s*$/, "").trim();

  return HEVY_NAMES[key] ?? HEVY_NAMES[bare] ?? HEVY_DIRECT[key] ?? HEVY_DIRECT[bare] ?? null;
}

/* ------------------------------------------------------------------ */
/* Normalización                                                       */
/* ------------------------------------------------------------------ */

const num = (v: string) => {
  if (v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

export function normalizeHevy(rows: HevyRow[]): { workouts: ParsedWorkout[]; skipped: number } {
  const byWorkout = new Map<string, ParsedWorkout>();
  let skipped = 0;

  for (const r of rows) {
    const start = parseHevyDate(r.start_time);
    const exerciseName = r.exercise_title;
    if (!start || !exerciseName) {
      skipped++;
      continue;
    }

    const key = `${r.title}|${r.start_time}`;
    let workout = byWorkout.get(key);

    if (!workout) {
      const end = parseHevyDate(r.end_time);
      workout = {
        title: r.title || "Entrenamiento",
        startedAt: start.toISOString(),
        finishedAt: end ? end.toISOString() : null,
        durationSec: end ? Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000)) : 0,
        notes: r.description ?? "",
        exercises: [],
      };
      byWorkout.set(key, workout);
    }

    let exercise = workout.exercises.at(-1);
    if (!exercise || exercise.hevyName !== exerciseName) {
      const matchedName = matchExerciseName(exerciseName);
      exercise = {
        hevyName: exerciseName,
        name: matchedName ?? exerciseName,
        matched: Boolean(matchedName),
        notes: r.exercise_notes ?? "",
        sets: [],
      };
      workout.exercises.push(exercise);
    }

    exercise.sets.push({
      reps: num(r.reps) ?? 0,
      weight: num(r.weight_kg) ?? 0,
      rpe: num(r.rpe),
      warmup: (r.set_type ?? "").toLowerCase() === "warmup",
      distanceKm: num(r.distance_km),
      durationSec: num(r.duration_seconds),
    });
  }

  const workouts = [...byWorkout.values()].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
  );

  return { workouts, skipped };
}

function median(values: number[]) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Reconstruye rutinas a partir del histórico: Hevy guarda en `title` el nombre
 * de la rutina usada, así que cada título recurrente es un día de rutina.
 *
 * No se copia una sola sesión (si la última fue corta, saldría una rutina
 * mutilada): se miran las últimas `window` sesiones de ese título, se quedan los
 * ejercicios que aparecen en al menos la mitad, y series y repeticiones salen de
 * la mediana y del rango observado.
 */
export function routinesFromWorkouts(workouts: ParsedWorkout[], minSessions = 2, window = 5) {
  const byTitle = new Map<string, ParsedWorkout[]>();
  for (const w of workouts) {
    if (!byTitle.has(w.title)) byTitle.set(w.title, []);
    byTitle.get(w.title)!.push(w);
  }

  return [...byTitle.entries()]
    .filter(([, list]) => list.length >= minSessions)
    .map(([title, list]) => {
      const recent = list.slice(-window);

      // Orden de referencia: el de la sesión con más ejercicios.
      const template = recent.reduce((best, w) => (w.exercises.length > best.exercises.length ? w : best), recent[0]);

      type Agg = { name: string; matched: boolean; appearances: number; setCounts: number[]; reps: number[]; weights: number[] };
      const agg = new Map<string, Agg>();

      for (const w of recent) {
        for (const e of w.exercises) {
          const working = e.sets.filter((s) => !s.warmup);
          if (working.length === 0) continue;
          const cur = agg.get(e.name) ?? {
            name: e.name,
            matched: e.matched,
            appearances: 0,
            setCounts: [],
            reps: [],
            weights: [],
          };
          cur.appearances += 1;
          cur.setCounts.push(working.length);
          cur.reps.push(...working.map((s) => s.reps).filter((n) => n > 0));
          cur.weights.push(...working.map((s) => s.weight));
          agg.set(e.name, cur);
        }
      }

      const threshold = Math.max(1, Math.ceil(recent.length / 2));
      const order = new Map(template.exercises.map((e, i) => [e.name, i]));

      const exercises = [...agg.values()]
        .filter((a) => a.appearances >= threshold)
        .sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99))
        .map((a) => {
          const repsMin = a.reps.length ? Math.min(...a.reps) : 8;
          const repsMax = a.reps.length ? Math.max(...a.reps) : 12;
          return {
            name: a.name,
            matched: a.matched,
            targetSets: Math.max(1, median(a.setCounts)),
            targetRepsMin: repsMin,
            targetRepsMax: Math.max(repsMax, repsMin),
            targetWeight: a.weights.length ? Math.max(...a.weights) : null,
          };
        });

      return { name: title, sessions: list.length, exercises };
    })
    .filter((r) => r.exercises.length > 0)
    .sort((a, b) => b.sessions - a.sessions);
}
