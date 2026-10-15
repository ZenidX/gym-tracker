// Use case: GetActiveWorkout (BC training). La sesión en curso, si la hay.

import type { WorkoutRepositoryPort } from "@/ddd/application/ports/training/workout-repository-port";

export interface ActiveWorkoutDto {
  id: string;
  title: string;
  startedAt: string;
}

export class GetActiveWorkoutUseCase {
  constructor(private readonly deps: { workoutRepo: WorkoutRepositoryPort }) {}

  async execute(input: { user_id: string }): Promise<{ active: ActiveWorkoutDto | null }> {
    const workout = await this.deps.workoutRepo.findActive(input.user_id);
    if (!workout) return { active: null };
    return {
      active: {
        id: workout.id.value,
        title: workout.title,
        startedAt: workout.started_at.toISOString(),
      },
    };
  }
}
