// Use case: GetWorkout (BC training). El repositorio filtra por usuario, así
// que un id ajeno se comporta como inexistente.

import { NotFoundError } from "@/ddd/application/errors";
import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";
import { toWorkoutDto, type WorkoutDto } from "@/ddd/application/dtos/training/workout-dto";

export class GetWorkoutUseCase {
  constructor(private readonly deps: { workoutRepo: WorkoutRepositoryPort }) {}

  async execute(input: { user_id: string; workout_id: string }): Promise<WorkoutDto> {
    const workout = await this.deps.workoutRepo.findById(input.workout_id, input.user_id);
    if (!workout) throw new NotFoundError("Entrenamiento no encontrado");
    return toWorkoutDto(workout);
  }
}
