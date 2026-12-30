// Contenedor de dependencias: el único sitio donde se decide qué adaptador
// concreto implementa cada puerto. Los casos de uso solo conocen interfaces, y
// cambiar de persistencia se hace aquí.
//
// Es perezoso y memorizado: los route handlers de Next se ejecutan por
// petición, y no interesa reconstruir esto en cada una.

import { ProgressionService } from "@/ddd/domain/services/training/progression-service";
import { MongooseExerciseRepository } from "./persistence/mongoose/exercise-repository";
import { MongooseRoutineRepository } from "./persistence/mongoose/routine-repository";
import { MongooseWorkoutRepository } from "./persistence/mongoose/workout-repository";

import { SessionPlanner } from "@/ddd/application/services/session-planner";
import { AlignHistoryUseCase } from "@/ddd/application/use_cases/training/align-history";
import { DeleteWorkoutUseCase } from "@/ddd/application/use_cases/training/delete-workout";
import { GetActiveWorkoutUseCase } from "@/ddd/application/use_cases/training/get-active-workout";
import { GetWorkoutUseCase } from "@/ddd/application/use_cases/training/get-workout";
import { ListWorkoutsUseCase } from "@/ddd/application/use_cases/training/list-workouts";
import { GetTodayUseCase } from "@/ddd/application/use_cases/training/get-today";
import { LogRunUseCase } from "@/ddd/application/use_cases/training/log-run";
import { StartWorkoutUseCase } from "@/ddd/application/use_cases/training/start-workout";
import { UpdateWorkoutUseCase } from "@/ddd/application/use_cases/training/update-workout";
import {
  CreateRoutineUseCase,
  DeleteRoutineUseCase,
  GetRoutineUseCase,
  ListRoutinesUseCase,
  UpdateRoutineUseCase,
} from "@/ddd/application/use_cases/training/save-routine";

function build() {
  const workoutRepo = new MongooseWorkoutRepository();
  const routineRepo = new MongooseRoutineRepository();
  const exerciseRepo = new MongooseExerciseRepository();
  const planner = new SessionPlanner({ workoutRepo, exerciseRepo, progression: new ProgressionService() });

  return {
    repos: { workoutRepo, routineRepo, exerciseRepo },
    training: {
      startWorkout: new StartWorkoutUseCase({ workoutRepo, routineRepo, planner }),
      getToday: new GetTodayUseCase({ workoutRepo, routineRepo, planner }),
      alignHistory: new AlignHistoryUseCase({ workoutRepo, routineRepo }),
      logRun: new LogRunUseCase({ workoutRepo, exerciseRepo }),
      updateWorkout: new UpdateWorkoutUseCase({ workoutRepo }),
      getWorkout: new GetWorkoutUseCase({ workoutRepo }),
      listWorkouts: new ListWorkoutsUseCase({ workoutRepo }),
      getActiveWorkout: new GetActiveWorkoutUseCase({ workoutRepo }),
      deleteWorkout: new DeleteWorkoutUseCase({ workoutRepo }),
      createRoutine: new CreateRoutineUseCase({ routineRepo }),
      updateRoutine: new UpdateRoutineUseCase({ routineRepo }),
      getRoutine: new GetRoutineUseCase({ routineRepo }),
      listRoutines: new ListRoutinesUseCase({ routineRepo }),
      deleteRoutine: new DeleteRoutineUseCase({ routineRepo }),
    },
  };
}

export type Container = ReturnType<typeof build>;

let instance: Container | null = null;

export function container(): Container {
  if (!instance) instance = build();
  return instance;
}
