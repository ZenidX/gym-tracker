// Qué cargas tocan en cada ejercicio de un día, mirando lo que se hizo antes.
// Lo usan la portada (para enseñarlo) y StartWorkout (para precargarlo): así lo
// que se ve antes de empezar es exactamente lo que sale al empezar.

import type { ExerciseRepositoryPort } from "@/ddd/application/ports/catalog/exercise-repository-port";
import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";
import { ProgressionService } from "@/ddd/domain/services/training/progression-service";
import type { RoutineExercise } from "@/ddd/domain/value_objects/training/routine-day";

export interface PlannedExercise {
  exercise_id: string;
  name: string;
  slug: string | null;
  muscle_group: string;
  block: string;
  rest_sec: number;
  notes: string;
  target_sets: number;
  reps_min: number;
  reps_max: number;
  weight: number;
  reps: number;
  reason: string;
  last: { weight: number; reps: number; date: Date } | null;
}

export class SessionPlanner {
  constructor(
    private readonly deps: {
      workoutRepo: WorkoutRepositoryPort;
      exerciseRepo: ExerciseRepositoryPort;
      progression: ProgressionService;
    },
  ) {}

  async plan(userId: string, planned: readonly RoutineExercise[]): Promise<PlannedExercise[]> {
    const ids = planned.map((e) => e.exercise_id.value);
    const [catalog, past] = await Promise.all([
      this.deps.exerciseRepo.findByIds(ids, userId),
      this.deps.workoutRepo.findRecentWithExercises(userId, ids, 40),
    ]);
    const byId = new Map(catalog.map((c) => [c.id, c]));

    return planned.map((e) => {
      const exId = e.exercise_id.value;
      const info = byId.get(exId);

      // Las dos últimas veces que se hizo de verdad, de más reciente a menos: una
      // sesión cerrada sin marcar ese ejercicio no dice nada de la carga.
      const done = past.filter((w) => (w.exerciseOf(exId)?.effectiveSets.length ?? 0) > 0).slice(0, 2);
      const sessions = done.map((w) => w.exerciseOf(exId)!);
      const daysOff = done[0] ? (Date.now() - done[0].date.getTime()) / 86_400_000 : 0;
      const failedStreak = sessions.filter((s) => Math.min(...s.effectiveSets.map((x) => x.reps)) < e.reps.min).length;

      const next = this.deps.progression.suggest(
        sessions[0]?.effectiveSets ?? [],
        { sets: e.target_sets, reps: e.reps, weight: e.target_weight },
        { isBodyweight: info?.is_bodyweight ?? false, failedStreak, daysOff },
      );
      const top = sessions[0]?.topSet;

      return {
        exercise_id: exId,
        name: e.name,
        slug: info?.slug ?? null,
        muscle_group: info?.muscle_group ?? "otro",
        block: e.block,
        rest_sec: e.rest_sec,
        notes: e.notes,
        target_sets: e.target_sets,
        reps_min: e.reps.min,
        reps_max: e.reps.max,
        weight: next.weight,
        reps: next.reps,
        reason: next.reason,
        last: top ? { weight: top.weight, reps: top.reps, date: done[0].date } : null,
      };
    });
  }
}
