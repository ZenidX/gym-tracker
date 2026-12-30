// Use case: AlignHistory (BC training).
//
// Pone el historial importado (Hevy) en el formato de la app: una sesión titulada
// como un día del plan pasa a ser de ese día, con sus nombres y circuitos.
// Repetirlo no cambia nada, así que se puede pasar tras cada importación.

import { NotFoundError } from "@/application/errors";
import type { RoutineRepositoryPort } from "@/application/ports/training/routine-repository-port";
import type { WorkoutRepositoryPort } from "@/application/ports/training/workout-repository-port";
import { displayName } from "@/domain/services/catalog/exercise-names";

export interface AlignedWorkout {
  id: string;
  date: string;
  before: string;
  after: string;
  totalSets: number;
  totalVolume: number;
}

/** "Tabla 1 ." y "tabla 1" son el mismo día. */
const key = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export class AlignHistoryUseCase {
  constructor(private readonly deps: { workoutRepo: WorkoutRepositoryPort; routineRepo: RoutineRepositoryPort }) {}

  async execute(input: { user_id: string; routine_id: string; dry_run?: boolean }): Promise<{ changed: AlignedWorkout[] }> {
    const routine = await this.deps.routineRepo.findById(input.routine_id, input.user_id);
    if (!routine) throw new NotFoundError("Rutina no encontrada");

    const dayByKey = new Map(routine.days.map((d) => [key(d.name), d]));
    const workouts = await this.deps.workoutRepo.list(input.user_id, { status: "finalizado", limit: 5000 });

    const changed: AlignedWorkout[] = [];
    for (const w of workouts) {
      const before = JSON.stringify(w.toProps());
      const title = w.title;

      const day = w.routine_id ? undefined : dayByKey.get(key(w.title));
      if (day) w.adoptInto({ routine_id: routine.id.value, routine_name: routine.name, day });
      w.renameExercises(displayName);
      w.dropImpossibleDuration();

      if (JSON.stringify(w.toProps()) === before) continue;
      if (!input.dry_run) await this.deps.workoutRepo.save(w);
      changed.push({
        id: w.id.value,
        date: w.date.toISOString(),
        before: title,
        after: w.title,
        totalSets: w.totalSets,
        totalVolume: w.totalVolume,
      });
    }
    return { changed };
  }
}
