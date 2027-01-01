// Contenedor de dependencias: el único sitio donde se decide qué adaptador
// concreto implementa cada puerto. Los casos de uso solo conocen interfaces, y
// cambiar de persistencia se hace aquí.
//
// Es perezoso y memorizado: los route handlers de Next se ejecutan por
// petición, y no interesa reconstruir esto en cada una.

import { ProgressionService } from "@/domain/services/training/progression-service";
import { MongooseAccountRepository } from "./persistence/mongoose/account-repository";
import { secrets } from "./auth/secrets";
import { MongooseExerciseRepository } from "./persistence/mongoose/exercise-repository";
import { MongooseRoutineRepository } from "./persistence/mongoose/routine-repository";
import { MongooseSocialRepository } from "./persistence/mongoose/social-repository";
import { MongooseWorkoutRepository } from "./persistence/mongoose/workout-repository";

import { SessionPlanner } from "@/application/services/session-planner";
import {
  ChangePasswordUseCase,
  DeleteAccountUseCase,
  IssuePasswordResetUseCase,
  ResetPasswordUseCase,
} from "@/application/use_cases/identity/manage-password";
import {
  BlockUseCase,
  FollowUseCase,
  GetOwnProfileUseCase,
  GetProfileUseCase,
  LeaveSocialUseCase,
  ListPeopleUseCase,
  SaveProfileUseCase,
  SuggestUsernameUseCase,
} from "@/application/use_cases/social/people";
import {
  CopyWorkoutUseCase,
  GetActivityUseCase,
  GetFeedUseCase,
  GetSharedWorkoutUseCase,
  HideWorkoutUseCase,
  ReactUseCase,
} from "@/application/use_cases/social/shared-workouts";
import { StartWithPlanUseCase } from "@/application/use_cases/training/start-with-plan";
import { AlignHistoryUseCase } from "@/application/use_cases/training/align-history";
import { DeleteWorkoutUseCase } from "@/application/use_cases/training/delete-workout";
import { GetActiveWorkoutUseCase } from "@/application/use_cases/training/get-active-workout";
import { GetWorkoutUseCase } from "@/application/use_cases/training/get-workout";
import { ListWorkoutsUseCase } from "@/application/use_cases/training/list-workouts";
import { GetTodayUseCase } from "@/application/use_cases/training/get-today";
import { LogRunUseCase } from "@/application/use_cases/training/log-run";
import { ReopenWorkoutUseCase } from "@/application/use_cases/training/reopen-workout";
import { StartWorkoutUseCase } from "@/application/use_cases/training/start-workout";
import { UpdateWorkoutUseCase } from "@/application/use_cases/training/update-workout";
import {
  CreateRoutineUseCase,
  DeleteRoutineUseCase,
  GetRoutineUseCase,
  ListRoutinesUseCase,
  UpdateRoutineUseCase,
} from "@/application/use_cases/training/save-routine";

function build() {
  const workoutRepo = new MongooseWorkoutRepository();
  const routineRepo = new MongooseRoutineRepository();
  const exerciseRepo = new MongooseExerciseRepository();
  const socialRepo = new MongooseSocialRepository();
  const accountRepo = new MongooseAccountRepository(socialRepo);
  const identity = { accountRepo, secrets };
  const createRoutine = new CreateRoutineUseCase({ routineRepo });
  const planner = new SessionPlanner({ workoutRepo, exerciseRepo, progression: new ProgressionService() });

  return {
    repos: { workoutRepo, routineRepo, exerciseRepo, accountRepo },
    identity: {
      changePassword: new ChangePasswordUseCase(identity),
      issuePasswordReset: new IssuePasswordResetUseCase(identity),
      resetPassword: new ResetPasswordUseCase(identity),
      deleteAccount: new DeleteAccountUseCase(identity),
    },
    social: {
      saveProfile: new SaveProfileUseCase({ socialRepo }),
      getOwnProfile: new GetOwnProfileUseCase({ socialRepo }),
      suggestUsername: new SuggestUsernameUseCase({ socialRepo }),
      leave: new LeaveSocialUseCase({ socialRepo }),
      getProfile: new GetProfileUseCase({ socialRepo }),
      people: new ListPeopleUseCase({ socialRepo }),
      follow: new FollowUseCase({ socialRepo }),
      block: new BlockUseCase({ socialRepo }),
      feed: new GetFeedUseCase({ socialRepo }),
      getWorkout: new GetSharedWorkoutUseCase({ socialRepo }),
      react: new ReactUseCase({ socialRepo }),
      hideWorkout: new HideWorkoutUseCase({ socialRepo }),
      copyWorkout: new CopyWorkoutUseCase({ socialRepo, createRoutine }),
      activity: new GetActivityUseCase({ socialRepo }),
    },
    training: {
      startWorkout: new StartWorkoutUseCase({ workoutRepo, routineRepo, planner }),
      getToday: new GetTodayUseCase({ workoutRepo, routineRepo, planner }),
      alignHistory: new AlignHistoryUseCase({ workoutRepo, routineRepo }),
      logRun: new LogRunUseCase({ workoutRepo, exerciseRepo }),
      updateWorkout: new UpdateWorkoutUseCase({ workoutRepo }),
      reopenWorkout: new ReopenWorkoutUseCase({ workoutRepo }),
      getWorkout: new GetWorkoutUseCase({ workoutRepo }),
      listWorkouts: new ListWorkoutsUseCase({ workoutRepo }),
      getActiveWorkout: new GetActiveWorkoutUseCase({ workoutRepo }),
      deleteWorkout: new DeleteWorkoutUseCase({ workoutRepo }),
      createRoutine,
      startWithPlan: new StartWithPlanUseCase({ exerciseRepo, accountRepo, createRoutine }),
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
