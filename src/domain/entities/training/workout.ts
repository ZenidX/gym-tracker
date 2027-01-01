// Workout — raíz del agregado de una sesión de entrenamiento (BC training).
// Colección: `workouts`.
//
// Invariantes que antes no tenía nadie y se colaban a la base de datos:
//   - "finalizado" exige `finished_at`; "activo" exige que NO lo tenga.
//   - la duración de una sesión finalizada se deriva del reloj, no se acepta a
//     ciegas desde el cliente.
//   - el volumen y el recuento de series son SIEMPRE calculados; dejaron de ser
//     campos que el cliente podía mandar descuadrados.
//
// Convención del proyecto: ctor privado + create()/reconstitute(), datos en
// snake_case, métodos en camelCase.

import { AggregateRoot } from "@/domain/entities/shared/aggregate-root";
import { RoutineId, UserId, WorkoutId } from "@/domain/value_objects/shared/ids";
import type { RoutineDay } from "@/domain/value_objects/training/routine-day";
import { WorkoutExercise, type WorkoutExerciseProps } from "@/domain/value_objects/training/workout-exercise";

export type WorkoutStatus = "activo" | "finalizado";

export interface WorkoutProps {
  id: string;
  user_id: string;
  routine_id: string | null;
  day_name: string;
  title: string;
  date: Date;
  started_at: Date;
  finished_at: Date | null;
  duration_sec: number;
  status: WorkoutStatus;
  notes: string;
  exercises: WorkoutExerciseProps[];
}

export interface NewWorkoutProps {
  id: string;
  user_id: string;
  routine_id?: string | null;
  day_name?: string;
  title: string;
  started_at?: Date;
  exercises?: WorkoutExerciseProps[];
}

/** Más allá de esto no es un entreno largo: es una sesión que se quedó abierta. */
const MAX_SESSION_SEC = 12 * 3600;

export class Workout extends AggregateRoot<WorkoutId> {
  private constructor(
    id: WorkoutId,
    readonly user_id: UserId,
    private _routine_id: RoutineId | null,
    private _day_name: string,
    private _title: string,
    private _date: Date,
    private _started_at: Date,
    private _finished_at: Date | null,
    private _duration_sec: number,
    private _status: WorkoutStatus,
    private _notes: string,
    private _exercises: WorkoutExercise[],
  ) {
    super(id);
  }

  /** Sesión nueva: siempre nace activa y sin fecha de fin. */
  static start(props: NewWorkoutProps): Workout {
    const started = props.started_at ?? new Date();
    if (!props.title?.trim()) throw new Error("La sesión necesita un título");

    return new Workout(
      WorkoutId.of(props.id),
      UserId.of(props.user_id),
      props.routine_id ? RoutineId.of(props.routine_id) : null,
      props.day_name ?? "",
      props.title.trim(),
      started,
      started,
      null,
      0,
      "activo",
      "",
      (props.exercises ?? []).map((e) => WorkoutExercise.create(e)),
    );
  }

  /** Rehidratación desde persistencia: valida lo que ya está guardado. */
  static reconstitute(props: WorkoutProps): Workout {
    if (props.status === "finalizado" && !props.finished_at) {
      throw new Error(`Workout ${props.id} está finalizado sin fecha de fin`);
    }

    return new Workout(
      WorkoutId.of(props.id),
      UserId.of(props.user_id),
      props.routine_id ? RoutineId.of(props.routine_id) : null,
      props.day_name,
      props.title,
      props.date,
      props.started_at,
      props.finished_at,
      props.duration_sec,
      props.status,
      props.notes,
      (props.exercises ?? []).map((e) => WorkoutExercise.create(e)),
    );
  }

  get routine_id(): RoutineId | null {
    return this._routine_id;
  }
  get title(): string {
    return this._title;
  }
  get day_name(): string {
    return this._day_name;
  }
  get date(): Date {
    return this._date;
  }
  get started_at(): Date {
    return this._started_at;
  }
  get finished_at(): Date | null {
    return this._finished_at;
  }
  get duration_sec(): number {
    return this._duration_sec;
  }
  get status(): WorkoutStatus {
    return this._status;
  }
  get notes(): string {
    return this._notes;
  }
  get exercises(): readonly WorkoutExercise[] {
    return this._exercises;
  }
  get isActive(): boolean {
    return this._status === "activo";
  }

  /* --- cálculos: nunca se aceptan desde fuera ------------------------- */

  get totalVolume(): number {
    return Math.round(this._exercises.reduce((acc, e) => acc + e.volume, 0));
  }

  get totalSets(): number {
    return this._exercises.reduce((acc, e) => acc + e.effectiveSets.length, 0);
  }

  get hasPendingSets(): boolean {
    return this._exercises.some((e) => e.sets.some((s) => !s.done));
  }

  exerciseOf(exerciseId: string): WorkoutExercise | null {
    return this._exercises.find((e) => e.exercise_id.value === exerciseId) ?? null;
  }

  /* --- comandos ------------------------------------------------------- */

  rename(title: string): void {
    if (!title.trim()) throw new Error("El título no puede quedar vacío");
    this._title = title.trim();
  }

  annotate(notes: string): void {
    this._notes = notes;
  }

  moveTo(date: Date): void {
    this._date = date;
  }

  replaceExercises(exercises: WorkoutExerciseProps[]): void {
    this.assertEditable();
    this._exercises = exercises.map((e) => WorkoutExercise.create(e));
  }

  /**
   * Cierra la sesión. La duración sale del reloj salvo que se pase una medida
   * (el cronómetro del cliente, que sigue contando con la pantalla apagada).
   */
  finish(at: Date = new Date(), measuredSec?: number): void {
    if (this._status === "finalizado") return;
    if (at < this.started_at) throw new Error("Una sesión no puede acabar antes de empezar");

    this._status = "finalizado";
    this._finished_at = at;
    this._duration_sec =
      measuredSec != null && measuredSec >= 0
        ? Math.round(measuredSec)
        : Math.round((at.getTime() - this.started_at.getTime()) / 1000);
    this.dropImpossibleDuration();
  }

  /**
   * Retoma una sesión terminada a medias. El inicio se corre para que el reloj
   * siga desde lo ya entrenado, sin contar los días de por medio; `date` no
   * cambia, así que en el historial sigue siendo del día en que se empezó.
   */
  reopen(at: Date = new Date()): void {
    if (this._status === "activo") return;
    this._started_at = new Date(at.getTime() - this._duration_sec * 1000);
    this._status = "activo";
    this._finished_at = null;
    this._duration_sec = 0;
  }

  /**
   * Una sesión hecha fuera (Hevy) o antes de existir el plan pasa a ser del día
   * que le corresponde. Es solo cómo se nombra y se agrupa: series, cargas y
   * fechas no cambian.
   */
  adoptInto(plan: { routine_id: string; routine_name: string; day: RoutineDay }): void {
    const planned = new Map(plan.day.exercises.map((e) => [e.exercise_id.value, e]));
    this._routine_id = RoutineId.of(plan.routine_id);
    this._day_name = plan.day.name;
    this._title = `${plan.routine_name} · ${plan.day.name}`;
    this._exercises = this._exercises.map((e) => {
      const target = planned.get(e.exercise_id.value);
      if (!target) return e;
      return WorkoutExercise.create({ ...e.toProps(), name: target.name, block: target.block, rest_sec: target.rest_sec });
    });
  }

  renameExercises(rename: (name: string) => string): void {
    this._exercises = this._exercises.map((e) => WorkoutExercise.create({ ...e.toProps(), name: rename(e.name) }));
  }

  /** Duraciones imposibles (la sesión se quedó abierta) pasan a "sin medir". */
  dropImpossibleDuration(): void {
    if (this._duration_sec > MAX_SESSION_SEC) this._duration_sec = 0;
  }

  private assertEditable(): void {
    if (this._status === "finalizado") {
      // Editar el historial se hace con un caso de uso propio, no colando
      // cambios por la ruta de la sesión en curso.
      throw new Error("La sesión ya está finalizada");
    }
  }

  toProps(): WorkoutProps {
    return {
      id: this.id.value,
      user_id: this.user_id.value,
      routine_id: this.routine_id?.value ?? null,
      day_name: this._day_name,
      title: this._title,
      date: this._date,
      started_at: this.started_at,
      finished_at: this._finished_at,
      duration_sec: this._duration_sec,
      status: this._status,
      notes: this._notes,
      exercises: this._exercises.map((e) => e.toProps()),
    };
  }
}
