// Use case: StartWorkout (BC training).
//
// Arranca una sesión. Si viene de una rutina, precarga los ejercicios del día
// aplicando la progresión sobre las dos últimas veces que se hizo cada uno.
//
// Reglas que antes vivían sueltas en el route handler:
//   - una sola sesión activa por usuario;
//   - el día se identifica por id y, en su defecto, por posición (los días
//     sembrados por script podían no tener id);
//   - el grupo muscular de cada ejercicio se toma del catálogo, no del cliente.

import { z } from "zod";
import { ConflictError, NotFoundError, ValidationError } from "@/ddd/application/errors";
import type { ExerciseRepositoryPort } from "@/ddd/application/ports/catalog/exercise-repository-port";
import type { RoutineRepositoryPort } from "@/ddd/application/ports/training/routine-repository-port";
import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";
import { Workout } from "@/ddd/domain/entities/training/workout";
import { ProgressionService } from "@/ddd/domain/services/training/progression-service";
import type { RoutineExercise } from "@/ddd/domain/value_objects/training/routine-day";
import type { WorkoutExerciseProps } from "@/ddd/domain/value_objects/training/workout-exercise";

export const StartWorkoutInputSchema = z.object({
  user_id: z.string(),
  routine_id: z.string().nullable().optional(),
  day_id: z.string().nullable().optional(),
  day_index: z.number().int().min(0).max(30).nullable().optional(),
  title: z.string().max(80).optional(),
});

export type StartWorkoutInput = z.infer<typeof StartWorkoutInputSchema>;

export interface StartWorkoutDeps {
  readonly workoutRepo: WorkoutRepositoryPort;
  readonly routineRepo: RoutineRepositoryPort;
  readonly exerciseRepo: ExerciseRepositoryPort;
  readonly progression: ProgressionService;
}

export class StartWorkoutUseCase {
  constructor(private readonly deps: StartWorkoutDeps) {}

  async execute(input: StartWorkoutInput): Promise<{ id: string }> {
    const parsed = StartWorkoutInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Datos inválidos para empezar la sesión",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const { user_id, routine_id, day_id, day_index, title } = parsed.data;

    if (await this.deps.workoutRepo.findActive(user_id)) {
      throw new ConflictError("Ya tienes un entrenamiento en curso");
    }

    const desdeRutina = Boolean(routine_id) && (Boolean(day_id) || day_index != null);
    if (!desdeRutina) {
      const workout = Workout.start({
        id: this.deps.workoutRepo.nextId(),
        user_id,
        title: title ?? "Entrenamiento libre",
      });
      await this.deps.workoutRepo.save(workout);
      return { id: workout.id.value };
    }

    const routine = await this.deps.routineRepo.findById(routine_id!, user_id);
    if (!routine) throw new NotFoundError("Rutina no encontrada");

    const day = routine.findDay(day_id, day_index);
    if (!day) throw new NotFoundError("Día de rutina no encontrado");

    const exercises = await this.buildExercises(user_id, day.exercises);

    const workout = Workout.start({
      id: this.deps.workoutRepo.nextId(),
      user_id,
      routine_id: routine.id.value,
      day_name: day.name,
      title: `${routine.name} · ${day.name}`,
      exercises,
    });

    await this.deps.workoutRepo.save(workout);
    return { id: workout.id.value };
  }

  /** Precarga cada ejercicio del día con la carga que toca hoy. */
  private async buildExercises(
    userId: string,
    planned: readonly RoutineExercise[],
  ): Promise<WorkoutExerciseProps[]> {
    const ids = planned.map((e) => e.exercise_id.value);
    const catalog = await this.deps.exerciseRepo.findByIds(ids, userId);
    const byId = new Map(catalog.map((c) => [c.id, c]));

    const past = await this.deps.workoutRepo.findRecentWithExercises(userId, ids, 40);

    return planned.map((e) => {
      const exId = e.exercise_id.value;
      const info = byId.get(exId);

      // Las dos últimas veces que se hizo, de más reciente a menos.
      const sessions = past
        .map((w) => w.exerciseOf(exId))
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 2);

      const failedStreak = sessions.filter((s) => {
        const working = s.effectiveSets;
        return working.length > 0 && Math.min(...working.map((x) => x.reps)) < e.reps.min;
      }).length;

      const suggestion = this.deps.progression.suggest(
        sessions[0]?.effectiveSets ?? [],
        { sets: e.target_sets, reps: e.reps, weight: e.target_weight },
        { isBodyweight: info?.is_bodyweight ?? false, failedStreak },
      );

      return {
        exercise_id: exId,
        name: e.name,
        muscle_group: info?.muscle_group ?? "otro",
        rest_sec: e.rest_sec,
        notes: e.notes,
        suggestion: suggestion.reason,
        sets: Array.from({ length: e.target_sets }, () => ({
          reps: suggestion.reps,
          weight: suggestion.weight,
          done: false,
          warmup: false,
        })),
      } satisfies WorkoutExerciseProps;
    });
  }
}
