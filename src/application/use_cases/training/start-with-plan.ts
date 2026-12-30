// Quien acaba de registrarse no tiene plan: le crea uno suyo, editable, y lo activa.

import type { ExerciseRepositoryPort } from "@/application/ports/catalog/exercise-repository-port";
import type { AccountRepositoryPort } from "@/application/ports/identity/account-repository-port";
import { NotFoundError } from "@/application/errors";
import { STARTER_PLAN } from "@/domain/value_objects/training/starter-plan";
import type { CreateRoutineUseCase } from "./save-routine";

export class StartWithPlanUseCase {
  constructor(
    private readonly deps: {
      exerciseRepo: ExerciseRepositoryPort;
      accountRepo: AccountRepositoryPort;
      createRoutine: CreateRoutineUseCase;
    },
  ) {}

  async execute(input: { user_id: string }): Promise<{ id: string }> {
    const days = await Promise.all(
      STARTER_PLAN.days.map(async (d) => ({
        name: d.name,
        exercises: await Promise.all(
          d.exercises.map(async (e) => {
            const found = await this.deps.exerciseRepo.findBySlug(e.slug);
            if (!found) throw new NotFoundError(`No está en el catálogo: ${e.name}`);
            return {
              exerciseId: found.id, name: e.name, targetSets: e.sets, targetRepsMin: e.reps[0], targetRepsMax: e.reps[1],
              restSec: e.rest_sec, notes: e.notes ?? "",
            };
          }),
        ),
      })),
    );
    const { id } = await this.deps.createRoutine.execute({
      user_id: input.user_id, name: STARTER_PLAN.name, description: STARTER_PLAN.description, days,
    });
    await this.deps.accountRepo.activateRoutine(input.user_id, id);
    return { id };
  }
}
