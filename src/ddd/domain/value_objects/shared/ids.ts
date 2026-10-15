// Identificadores concretos, uno por agregado: así el compilador impide pasar
// un WorkoutId donde se espera un RoutineId, que con `string` pelado pasaba.

import { EntityId, assertObjectId } from "./entity-id";

export class UserId extends EntityId {
  static of(value: string): UserId {
    return new UserId(assertObjectId(value, "UserId"));
  }
}

export class WorkoutId extends EntityId {
  static of(value: string): WorkoutId {
    return new WorkoutId(assertObjectId(value, "WorkoutId"));
  }
}

export class RoutineId extends EntityId {
  static of(value: string): RoutineId {
    return new RoutineId(assertObjectId(value, "RoutineId"));
  }
}

export class RoutineDayId extends EntityId {
  static of(value: string): RoutineDayId {
    return new RoutineDayId(assertObjectId(value, "RoutineDayId"));
  }
}

export class ExerciseId extends EntityId {
  static of(value: string): ExerciseId {
    return new ExerciseId(assertObjectId(value, "ExerciseId"));
  }
}

export class BodyLogId extends EntityId {
  static of(value: string): BodyLogId {
    return new BodyLogId(assertObjectId(value, "BodyLogId"));
  }
}
