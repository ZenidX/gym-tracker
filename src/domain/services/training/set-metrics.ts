export type SetLike = { reps?: number | null; weight?: number | null; done?: boolean; warmup?: boolean };

/** Volumen = suma de reps × peso de las series efectivas completadas. */
export function setsVolume(sets: SetLike[]) {
  return sets
    .filter((s) => s.done && !s.warmup)
    .reduce((acc, s) => acc + (s.reps ?? 0) * (s.weight ?? 0), 0);
}

export function countWorkingSets(sets: SetLike[]) {
  return sets.filter((s) => s.done && !s.warmup).length;
}

/** 1RM estimado (Epley). Devuelve 0 si no aplica. */
export function epley(weight: number, reps: number) {
  if (!weight || !reps) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function bestE1RM(sets: SetLike[]) {
  return sets
    .filter((s) => s.done && !s.warmup)
    .reduce((max, s) => Math.max(max, epley(s.weight ?? 0, s.reps ?? 0)), 0);
}
