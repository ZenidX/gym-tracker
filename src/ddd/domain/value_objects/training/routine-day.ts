// Un día de rutina y sus ejercicios objetivo.
//
// El id es OBLIGATORIO: sin él, dos días son indistinguibles y arrancar "Pull"
// acababa iniciando "Push". Quien construya un día sin id revienta aquí, no en
// la pantalla del gimnasio.

import { ExerciseId, RoutineDayId } from "@/ddd/domain/value_objects/shared/ids";
import { RepRange } from "./rep-range";

export interface RoutineExerciseProps {
  exercise_id: string;
  name: string;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  target_weight: number | null;
  rest_sec: number;
  notes: string;
  /** Ejercicios seguidos con el mismo bloque se hacen en circuito. "" = suelto. */
  block?: string;
}

/** Paso del calentamiento: texto y, si lo hay, su vídeo. */
export interface WarmupStep {
  text: string;
  url: string;
}

export interface RoutineDayProps {
  id: string;
  name: string;
  exercises: RoutineExerciseProps[];
  warmup?: WarmupStep[];
}

export class RoutineExercise {
  private constructor(
    readonly exercise_id: ExerciseId,
    readonly name: string,
    readonly target_sets: number,
    readonly reps: RepRange,
    readonly target_weight: number | null,
    readonly rest_sec: number,
    readonly notes: string,
    readonly block: string,
  ) {}

  static create(props: RoutineExerciseProps): RoutineExercise {
    if (props.target_sets < 1) throw new Error(`${props.name}: al menos una serie`);

    return new RoutineExercise(
      ExerciseId.of(props.exercise_id),
      props.name,
      props.target_sets,
      RepRange.of(props.target_reps_min, props.target_reps_max),
      props.target_weight ?? null,
      props.rest_sec ?? 90,
      props.notes ?? "",
      props.block?.trim() ?? "",
    );
  }

  toProps(): RoutineExerciseProps {
    return {
      exercise_id: this.exercise_id.value,
      name: this.name,
      target_sets: this.target_sets,
      target_reps_min: this.reps.min,
      target_reps_max: this.reps.max,
      target_weight: this.target_weight,
      rest_sec: this.rest_sec,
      notes: this.notes,
      block: this.block,
    };
  }
}

export class RoutineDay {
  private constructor(
    readonly id: RoutineDayId,
    readonly name: string,
    readonly exercises: readonly RoutineExercise[],
    readonly warmup: readonly WarmupStep[],
  ) {}

  static create(props: RoutineDayProps): RoutineDay {
    if (!props.id) throw new Error(`El día "${props.name}" no tiene identidad`);
    if (!props.name?.trim()) throw new Error("El día necesita un nombre");

    return new RoutineDay(
      RoutineDayId.of(props.id),
      props.name.trim(),
      (props.exercises ?? []).map((e) => RoutineExercise.create(e)),
      (props.warmup ?? []).map((s) => ({ text: s.text, url: s.url ?? "" })),
    );
  }

  toProps(): RoutineDayProps {
    return {
      id: this.id.value,
      name: this.name,
      exercises: this.exercises.map((e) => e.toProps()),
      warmup: this.warmup.map((s) => ({ ...s })),
    };
  }
}
