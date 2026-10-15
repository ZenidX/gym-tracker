/**
 * Doble progresión: se sube el peso cuando se completan todas las series en el
 * tope del rango de repeticiones; mientras tanto se suben repeticiones.
 *
 * No inventa cargas: si no hay histórico devuelve el objetivo de la rutina.
 */

export type PastSet = { reps: number; weight: number; done: boolean; warmup: boolean };

export type Target = {
  sets: number;
  repsMin: number;
  repsMax: number;
  weight: number | null;
};

export type Suggestion = {
  weight: number;
  reps: number;
  reason: string;
  /** "subir" | "mantener" | "bajar" | "inicio" */
  action: "subir" | "mantener" | "bajar" | "inicio";
};

/** Incremento razonable según la carga: los saltos absolutos escalan con el peso. */
export function stepFor(weight: number, isBodyweight = false) {
  if (isBodyweight) return 0;
  if (weight < 20) return 1;
  if (weight < 60) return 2.5;
  return 5;
}

function roundToStep(weight: number, step: number) {
  if (step <= 0) return Math.round(weight * 10) / 10;
  return Math.round(weight / step) * step;
}

/**
 * @param lastSets series efectivas de la última sesión con ese ejercicio
 * @param target   objetivo de la rutina (o null en entrenamiento libre)
 */
export function suggestNext(
  lastSets: PastSet[],
  target: Target | null,
  opts: { isBodyweight?: boolean; failedStreak?: number } = {},
): Suggestion {
  const working = lastSets.filter((s) => s.done && !s.warmup && (s.reps > 0 || s.weight > 0));

  const repsMin = target?.repsMin ?? 8;
  const repsMax = target?.repsMax ?? 12;
  const plannedSets = target?.sets ?? 3;

  if (working.length === 0) {
    return {
      weight: target?.weight ?? 0,
      reps: repsMin,
      reason: "Primera vez con este ejercicio: elige un peso con el que llegues al rango.",
      action: "inicio",
    };
  }

  const topWeight = Math.max(...working.map((s) => s.weight));
  const atTop = working.filter((s) => s.weight >= topWeight);
  const minRepsAtTop = Math.min(...atTop.map((s) => s.reps));
  const step = stepFor(topWeight, opts.isBodyweight);

  // Dos sesiones seguidas sin alcanzar el mínimo → descarga del 10%.
  if ((opts.failedStreak ?? 0) >= 2) {
    const deload = roundToStep(topWeight * 0.9, step);
    return {
      weight: deload,
      reps: repsMin,
      reason: `Dos sesiones sin llegar a ${repsMin} reps: baja a ${deload} kg y reconstruye.`,
      action: "bajar",
    };
  }

  // Todas las series en el tope del rango → sube peso y vuelve al mínimo.
  if (atTop.length >= plannedSets && minRepsAtTop >= repsMax) {
    const next = roundToStep(topWeight + step, step);
    return {
      weight: next,
      reps: repsMin,
      reason: `Cerraste ${plannedSets}×${repsMax} a ${topWeight} kg: toca subir a ${next} kg.`,
      action: "subir",
    };
  }

  // Dentro del rango → mismo peso, una repetición más.
  if (minRepsAtTop >= repsMin) {
    const reps = Math.min(minRepsAtTop + 1, repsMax);
    return {
      weight: topWeight,
      reps,
      reason: `Mantén ${topWeight} kg y busca ${reps} reps en todas las series.`,
      action: "mantener",
    };
  }

  const reached = atTop.filter((s) => s.reps >= repsMin).length;
  return {
    weight: topWeight,
    reps: repsMin,
    reason:
      reached > 0
        ? `Te faltó cerrar ${repsMin} reps en todas las series a ${topWeight} kg: repite el peso.`
        : `Aún no llegas a ${repsMin} reps a ${topWeight} kg: repite el peso.`,
    action: "mantener",
  };
}
