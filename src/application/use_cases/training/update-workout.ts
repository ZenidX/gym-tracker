// Use case: UpdateWorkout (BC training).
//
// Es el que usa el autoguardado de la sesión en vivo, y también el que la
// finaliza. Lo importante: el volumen y el recuento de series NO llegan del
// cliente — los calcula el agregado. Antes venían en el mismo PATCH y podían
// quedar descuadrados con las series reales.

import { z } from "zod";
import { NotFoundError, ValidationError } from "@/application/errors";
import type { WorkoutRepositoryPort } from "@/application/ports/training/workout-repository-port";

const SetSchema = z.object({
  reps: z.number().min(0).max(1000).nullable().default(0),
  weight: z.number().min(0).max(2000).nullable().default(0),
  rpe: z.number().min(1).max(10).nullable().default(null),
  durationSec: z.number().min(0).max(86400).nullable().default(null),
  distanceKm: z.number().min(0).max(1000).nullable().default(null),
  done: z.boolean().default(false),
  warmup: z.boolean().default(false),
});

export const UpdateWorkoutInputSchema = z.object({
  user_id: z.string(),
  workout_id: z.string(),
  title: z.string().max(80).optional(),
  notes: z.string().max(2000).optional(),
  date: z.string().optional(),
  status: z.enum(["activo", "finalizado"]).optional(),
  /** Cronómetro del cliente: sigue contando con la pantalla apagada. */
  durationSec: z.number().min(0).optional(),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string(),
        name: z.string(),
        muscleGroup: z.string().default("otro"),
        restSec: z.number().min(0).max(900).default(90),
        notes: z.string().max(500).default(""),
        suggestion: z.string().max(300).default(""),
        block: z.string().max(40).default(""),
        sets: z.array(SetSchema).max(60).default([]),
      }),
    )
    .max(60)
    .optional(),
});

export type UpdateWorkoutInput = z.infer<typeof UpdateWorkoutInputSchema>;

export interface UpdateWorkoutResult {
  ok: true;
  totalVolume: number;
  totalSets: number;
}

export class UpdateWorkoutUseCase {
  constructor(private readonly deps: { workoutRepo: WorkoutRepositoryPort }) {}

  async execute(input: UpdateWorkoutInput): Promise<UpdateWorkoutResult> {
    const parsed = UpdateWorkoutInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Datos inválidos para actualizar la sesión",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const data = parsed.data;

    const workout = await this.deps.workoutRepo.findById(data.workout_id, data.user_id);
    if (!workout) throw new NotFoundError("Entrenamiento no encontrado");

    if (data.title !== undefined) workout.rename(data.title);
    if (data.notes !== undefined) workout.annotate(data.notes);
    if (data.date !== undefined) workout.moveTo(new Date(data.date));

    // El autoguardado lleva debounce y puede llegar DESPUÉS de finalizar: en ese
    // caso se ignoran los ejercicios en vez de devolver un error que el usuario
    // vería como "error al guardar" con la sesión ya cerrada correctamente.
    if (data.exercises !== undefined && workout.isActive) {
      workout.replaceExercises(
        data.exercises.map((e) => ({
          exercise_id: e.exerciseId,
          name: e.name,
          muscle_group: e.muscleGroup,
          rest_sec: e.restSec,
          notes: e.notes,
          suggestion: e.suggestion,
          block: e.block,
          sets: e.sets.map((s) => ({
            reps: s.reps ?? 0,
            weight: s.weight ?? 0,
            rpe: s.rpe,
            duration_sec: s.durationSec,
            distance_km: s.distanceKm,
            done: s.done,
            warmup: s.warmup,
          })),
        })),
      );
    }

    if (data.status === "finalizado") {
      workout.finish(new Date(), data.durationSec);
    }

    await this.deps.workoutRepo.save(workout);

    return { ok: true, totalVolume: workout.totalVolume, totalSets: workout.totalSets };
  }
}
