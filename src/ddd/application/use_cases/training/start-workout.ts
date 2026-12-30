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
import type { RoutineRepositoryPort } from "@/ddd/application/ports/training/routine-repository-port";
import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";
import type { SessionPlanner } from "@/ddd/application/services/session-planner";
import { Workout } from "@/ddd/domain/entities/training/workout";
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
  readonly planner: SessionPlanner;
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

    const planned = await this.deps.planner.plan(user_id, day.exercises);
    const exercises: WorkoutExerciseProps[] = planned.map((p) => ({
      exercise_id: p.exercise_id,
      name: p.name,
      muscle_group: p.muscle_group,
      rest_sec: p.rest_sec,
      notes: p.notes,
      suggestion: p.reason,
      block: p.block,
      sets: Array.from({ length: p.target_sets }, () => ({
        reps: p.reps,
        weight: p.weight,
        done: false,
        warmup: false,
      })),
    }));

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
}
