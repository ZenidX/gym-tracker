// Routine — raíz del agregado de un plan de entrenamiento (BC training).
// Colección: `routines`. Una rutina tiene días, y cada día ejercicios objetivo.
//
// Invariante que nació de un fallo real: **cada día tiene identidad propia y
// obligatoria**. Los días sembrados por script se guardaron sin `_id` y la app
// arrancaba siempre el primero, porque `String(undefined) === String(undefined)`.
// Aquí un día sin id no se puede ni construir.

import { AggregateRoot } from "@/ddd/domain/entities/shared/aggregate-root";
import { RoutineId, UserId } from "@/ddd/domain/value_objects/shared/ids";
import { RoutineDay, type RoutineDayProps } from "@/ddd/domain/value_objects/training/routine-day";

export interface RoutineProps {
  id: string;
  user_id: string;
  name: string;
  description: string;
  days_per_week: number;
  days: RoutineDayProps[];
  archived: boolean;
  /** Intercala un día del plan de carrera al final de cada vuelta. */
  includes_running?: boolean;
}

export class Routine extends AggregateRoot<RoutineId> {
  private constructor(
    id: RoutineId,
    readonly user_id: UserId,
    private _name: string,
    private _description: string,
    private _days_per_week: number,
    private _days: RoutineDay[],
    private _archived: boolean,
    private _includes_running: boolean,
  ) {
    super(id);
  }

  static create(props: RoutineProps): Routine {
    if (!props.name?.trim()) throw new Error("La rutina necesita un nombre");

    return new Routine(
      RoutineId.of(props.id),
      UserId.of(props.user_id),
      props.name.trim(),
      props.description ?? "",
      props.days_per_week || Math.max(1, (props.days ?? []).length),
      (props.days ?? []).map((d) => RoutineDay.create(d)),
      props.archived ?? false,
      props.includes_running ?? false,
    );
  }

  static reconstitute(props: RoutineProps): Routine {
    return Routine.create(props);
  }

  get name(): string {
    return this._name;
  }
  get description(): string {
    return this._description;
  }
  get days_per_week(): number {
    return this._days_per_week;
  }
  get days(): readonly RoutineDay[] {
    return this._days;
  }
  get archived(): boolean {
    return this._archived;
  }

  get includes_running(): boolean {
    return this._includes_running;
  }

  alternateWithRunning(value: boolean): void {
    this._includes_running = value;
  }

  /**
   * Busca un día por su id y, como red, por posición. La posición existe
   * siempre; el id podía faltar en datos escritos fuera del modelo.
   */
  findDay(dayId: string | null | undefined, index?: number | null): RoutineDay | null {
    if (dayId) {
      const byId = this._days.find((d) => d.id.value === dayId);
      if (byId) return byId;
    }
    if (index != null && index >= 0 && index < this._days.length) return this._days[index];
    return null;
  }

  rename(name: string): void {
    if (!name.trim()) throw new Error("El nombre no puede quedar vacío");
    this._name = name.trim();
  }

  describe(description: string): void {
    this._description = description;
  }

  replaceDays(days: RoutineDayProps[]): void {
    this._days = days.map((d) => RoutineDay.create(d));
    this._days_per_week = Math.max(1, this._days.length);
  }

  archive(): void {
    this._archived = true;
  }

  toProps(): RoutineProps {
    return {
      id: this.id.value,
      user_id: this.user_id.value,
      name: this._name,
      description: this._description,
      days_per_week: this._days_per_week,
      days: this._days.map((d) => d.toProps()),
      archived: this._archived,
      includes_running: this._includes_running,
    };
  }
}
