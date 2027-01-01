// Use case: ReopenWorkout (BC training). Retoma una sesión que se terminó a
// medias: lo hecho se conserva y se sigue por donde iba.

import { ConflictError, NotFoundError } from "@/application/errors";
import type { WorkoutRepositoryPort } from "@/application/ports/training/workout-repository-port";

export class ReopenWorkoutUseCase {
  constructor(private readonly deps: { workoutRepo: WorkoutRepositoryPort }) {}

  async execute(input: { user_id: string; workout_id: string }): Promise<{ id: string }> {
    const workout = await this.deps.workoutRepo.findById(input.workout_id, input.user_id);
    if (!workout) throw new NotFoundError("Entrenamiento no encontrado");
    if (workout.isActive) return { id: workout.id.value };

    if (!workout.hasPendingSets) throw new ConflictError("Este entrenamiento ya está completo");
    if (await this.deps.workoutRepo.findActive(input.user_id)) {
      throw new ConflictError("Ya tienes otro entrenamiento en curso. Termínalo antes de seguir con este.");
    }

    workout.reopen();
    await this.deps.workoutRepo.save(workout);
    return { id: workout.id.value };
  }
}
