// Servicio de dominio: doble progresión.
//
// Es un servicio y no un método de Workout porque la decisión mira VARIAS
// sesiones pasadas más el objetivo de la rutina: no pertenece a ningún agregado
// concreto. La lógica es la misma que ya estaba probada en lib/progression.ts;
// aquí habla el lenguaje del dominio (WorkoutSet, RepRange) en vez de objetos
// planos.

import { RepRange } from "@/ddd/domain/value_objects/training/rep-range";
import type { WorkoutSet } from "@/ddd/domain/value_objects/training/workout-set";

export type ProgressionAction = "subir" | "mantener" | "bajar" | "inicio";

export interface ProgressionTarget {
  sets: number;
  reps: RepRange;
  weight: number | null;
}

export interface Progression {
  weight: number;
  reps: number;
  reason: string;
  action: ProgressionAction;
}

/** Incremento razonable según la carga: los saltos escalan con el peso. */
export function stepFor(weight: number, isBodyweight = false): number {
  if (isBodyweight) return 0;
  if (weight < 20) return 1;
  if (weight < 60) return 2.5;
  return 5;
}

function roundToStep(weight: number, step: number): number {
  if (step <= 0) return Math.round(weight * 10) / 10;
  return Math.round(weight / step) * step;
}

/**
 * Vuelta tras un parón: con semanas sin hacer un ejercicio, la última marca ya
 * no sirve de referencia. Son porcentajes prudentes, no una fórmula: la siguiente
 * sesión ya progresa con normalidad desde lo que se levante.
 */
const LAYOFFS = [
  { days: 56, factor: 0.7 },
  { days: 28, factor: 0.85 },
] as const;

export class ProgressionService {
  /**
   * @param lastSets series de la última sesión con ese ejercicio
   * @param target   objetivo de la rutina (null en entrenamiento libre)
   */
  suggest(
    lastSets: readonly WorkoutSet[],
    target: ProgressionTarget | null,
    opts: { isBodyweight?: boolean; failedStreak?: number; daysOff?: number } = {},
  ): Progression {
    const working = lastSets.filter((s) => s.isEffective && (s.reps > 0 || s.weight > 0));

    const reps = target?.reps ?? RepRange.of(8, 12);
    const plannedSets = target?.sets ?? 3;

    if (working.length === 0) {
      return {
        weight: target?.weight ?? 0,
        reps: reps.min,
        reason: "Primera vez con este ejercicio: elige un peso con el que llegues al rango.",
        action: "inicio",
      };
    }

    const topWeight = Math.max(...working.map((s) => s.weight));
    const atTop = working.filter((s) => s.weight >= topWeight);
    const minRepsAtTop = Math.min(...atTop.map((s) => s.reps));
    const step = stepFor(topWeight, opts.isBodyweight);

    const daysOff = opts.daysOff ?? 0;
    const layoff = LAYOFFS.find((l) => daysOff >= l.days);
    if (layoff) {
      const weeks = Math.round(daysOff / 7);
      const eased = Math.min(topWeight, roundToStep(topWeight * layoff.factor, step));
      return {
        weight: eased,
        reps: reps.min,
        reason:
          topWeight > 0
            ? `Llevas ${weeks} semanas sin hacerlo: empieza con ${eased} kg (venías de ${topWeight}).`
            : `Llevas ${weeks} semanas sin hacerlo: quédate en ${reps.min} y sin llegar al límite.`,
        action: "bajar",
      };
    }

    // Dos sesiones seguidas sin alcanzar el mínimo → descarga del 10%.
    if ((opts.failedStreak ?? 0) >= 2) {
      const deload = roundToStep(topWeight * 0.9, step);
      return {
        weight: deload,
        reps: reps.min,
        reason: `Dos sesiones sin llegar a ${reps.min} reps: baja a ${deload} kg y reconstruye.`,
        action: "bajar",
      };
    }

    // Todas las series en el tope del rango → sube peso y vuelve al mínimo.
    if (atTop.length >= plannedSets && reps.isAtTop(minRepsAtTop)) {
      const next = roundToStep(topWeight + step, step);
      return {
        weight: next,
        reps: reps.min,
        reason: `Cerraste ${plannedSets}×${reps.max} a ${topWeight} kg: toca subir a ${next} kg.`,
        action: "subir",
      };
    }

    // Dentro del rango → mismo peso, una repetición más.
    if (minRepsAtTop >= reps.min) {
      const next = Math.min(minRepsAtTop + 1, reps.max);
      return {
        weight: topWeight,
        reps: next,
        reason: `Mantén ${topWeight} kg y busca ${next} reps en todas las series.`,
        action: "mantener",
      };
    }

    const reached = atTop.filter((s) => s.reps >= reps.min).length;
    return {
      weight: topWeight,
      reps: reps.min,
      reason:
        reached > 0
          ? `Te faltó cerrar ${reps.min} reps en todas las series a ${topWeight} kg: repite el peso.`
          : `Aún no llegas a ${reps.min} reps a ${topWeight} kg: repite el peso.`,
      action: "mantener",
    };
  }
}
