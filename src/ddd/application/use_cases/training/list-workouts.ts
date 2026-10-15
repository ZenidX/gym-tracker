// Use case: ListWorkouts (BC training).

import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";
import { toWorkoutSummaryDto, type WorkoutSummaryDto } from "@/ddd/application/dtos/training/workout-dto";

export class ListWorkoutsUseCase {
  constructor(private readonly deps: { workoutRepo: WorkoutRepositoryPort }) {}

  async execute(input: {
    user_id: string;
    status?: "activo" | "finalizado";
    limit?: number;
  }): Promise<WorkoutSummaryDto[]> {
    const workouts = await this.deps.workoutRepo.list(input.user_id, {
      status: input.status,
      limit: Math.min(input.limit ?? 30, 200),
    });
    return workouts.map(toWorkoutSummaryDto);
  }
}
