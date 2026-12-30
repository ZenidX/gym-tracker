// Use case: LogRun (BC training).
//
// Una carrera del plan se registra de una vez, ya terminada. No pasa por la
// sesión "activa" a propósito: tener una tabla de fuerza a medias no debe
// impedir guardar lo que se acaba de correr.

import { z } from "zod";
import { NotFoundError, ValidationError } from "@/ddd/application/errors";
import type { ExerciseRepositoryPort } from "@/ddd/application/ports/catalog/exercise-repository-port";
import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";
import { Workout } from "@/ddd/domain/entities/training/workout";

const RUNNING_SLUG = "Running_Treadmill";

/** Identifica en el historial qué sesión del plan se hizo. */
export const runDayName = (day: number) => `Carrera · Día ${day}`;

export const LogRunInputSchema = z.object({
  user_id: z.string(),
  day: z.number().int().min(1).max(12),
  duration_sec: z.number().min(1).max(4 * 3600),
  completed: z.boolean(),
  effort: z.number().int().min(1).max(10).nullable().default(null),
  test_sec: z.number().min(1).max(3600).nullable().default(null),
  notes: z.string().max(1000).default(""),
});

export class LogRunUseCase {
  constructor(
    private readonly deps: { workoutRepo: WorkoutRepositoryPort; exerciseRepo: ExerciseRepositoryPort },
  ) {}

  async execute(input: z.input<typeof LogRunInputSchema>): Promise<{ id: string }> {
    const parsed = LogRunInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Datos inválidos para guardar la carrera",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const data = parsed.data;

    const running = await this.deps.exerciseRepo.findBySlug(RUNNING_SLUG);
    if (!running) throw new NotFoundError("Falta el ejercicio de carrera en el catálogo");

    const now = new Date();
    const isTest = data.test_sec !== null;
    const workout = Workout.start({
      id: this.deps.workoutRepo.nextId(),
      user_id: data.user_id,
      title: runDayName(data.day),
      // Una sesión dejada a medias queda en el historial, pero no cuenta como hecha.
      day_name: data.completed ? runDayName(data.day) : "",
      started_at: new Date(now.getTime() - data.duration_sec * 1000),
      exercises: [
        {
          exercise_id: running.id,
          name: "Carrera",
          muscle_group: running.muscle_group,
          rest_sec: 0,
          notes: isTest ? "Test de 1.000 metros" : "",
          suggestion: "",
          sets: [
            {
              duration_sec: Math.round(data.test_sec ?? data.duration_sec),
              distance_km: isTest ? 1 : null,
              rpe: data.effort,
              done: true,
            },
          ],
        },
      ],
    });
    workout.annotate([data.completed ? "" : "Sesión a medias.", data.notes.trim()].filter(Boolean).join(" "));
    workout.finish(now, data.duration_sec);

    await this.deps.workoutRepo.save(workout);
    return { id: workout.id.value };
  }
}
