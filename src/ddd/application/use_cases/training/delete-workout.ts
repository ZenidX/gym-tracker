// Use case: DeleteWorkout (BC training). Sirve para descartar la sesión en
// curso y para borrar una del historial.

import { NotFoundError } from "@/ddd/application/errors";
import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";

export class DeleteWorkoutUseCase {
  constructor(private readonly deps: { workoutRepo: WorkoutRepositoryPort }) {}

  async execute(input: { user_id: string; workout_id: string }): Promise<{ ok: true }> {
    const borrado = await this.deps.workoutRepo.delete(input.workout_id, input.user_id);
    if (!borrado) throw new NotFoundError("Entrenamiento no encontrado");
    return { ok: true };
  }
}
