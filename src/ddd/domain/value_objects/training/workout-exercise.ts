// Un ejercicio dentro de una sesión, con sus series.

import { ExerciseId } from "@/ddd/domain/value_objects/shared/ids";
import { WorkoutSet, type WorkoutSetProps } from "./workout-set";

export interface WorkoutExerciseProps {
  exercise_id: string;
  name: string;
  muscle_group: string;
  rest_sec: number;
  notes: string;
  suggestion: string;
  block?: string;
  sets: Partial<WorkoutSetProps>[];
}

export class WorkoutExercise {
  private constructor(
    readonly exercise_id: ExerciseId,
    readonly name: string,
    readonly muscle_group: string,
    readonly rest_sec: number,
    readonly notes: string,
    readonly suggestion: string,
    readonly sets: readonly WorkoutSet[],
    readonly block: string,
  ) {}

  static create(props: WorkoutExerciseProps): WorkoutExercise {
    if (!props.name?.trim()) throw new Error("El ejercicio necesita un nombre");
    if (props.rest_sec < 0) throw new Error("El descanso no puede ser negativo");

    return new WorkoutExercise(
      ExerciseId.of(props.exercise_id),
      props.name.trim(),
      props.muscle_group || "otro",
      props.rest_sec,
      props.notes ?? "",
      props.suggestion ?? "",
      (props.sets ?? []).map((s) => WorkoutSet.create(s)),
      props.block ?? "",
    );
  }

  get effectiveSets(): WorkoutSet[] {
    return this.sets.filter((s) => s.isEffective);
  }

  get volume(): number {
    return this.sets.reduce((acc, s) => acc + s.volume, 0);
  }

  get bestOneRepMax(): number {
    return this.effectiveSets.reduce((max, s) => Math.max(max, s.estimatedOneRepMax), 0);
  }

  /** Serie más pesada de las que cuentan; null si no se completó ninguna. */
  get topSet(): WorkoutSet | null {
    return this.effectiveSets.reduce<WorkoutSet | null>(
      (top, s) => (top === null || s.weight > top.weight ? s : top),
      null,
    );
  }

  toProps(): WorkoutExerciseProps {
    return {
      exercise_id: this.exercise_id.value,
      name: this.name,
      muscle_group: this.muscle_group,
      rest_sec: this.rest_sec,
      notes: this.notes,
      suggestion: this.suggestion,
      block: this.block,
      sets: this.sets.map((s) => s.toProps()),
    };
  }
}
