// Una serie. Inmutable: marcarla como hecha devuelve otra serie, no muta esta.
//
// Regla de dominio que antes vivía repartida por utils y endpoints: solo las
// series HECHAS y que no son calentamiento cuentan para volumen y para la
// progresión. Aquí se decide una vez y todo el mundo pregunta a `isEffective`.

export interface WorkoutSetProps {
  reps: number;
  weight: number;
  rpe: number | null;
  duration_sec: number | null;
  distance_km: number | null;
  done: boolean;
  warmup: boolean;
}

export class WorkoutSet {
  private constructor(
    readonly reps: number,
    readonly weight: number,
    readonly rpe: number | null,
    readonly duration_sec: number | null,
    readonly distance_km: number | null,
    readonly done: boolean,
    readonly warmup: boolean,
  ) {}

  static create(props: Partial<WorkoutSetProps> = {}): WorkoutSet {
    const reps = props.reps ?? 0;
    const weight = props.weight ?? 0;

    if (reps < 0) throw new Error("Las repeticiones no pueden ser negativas");
    if (weight < 0) throw new Error("El peso no puede ser negativo");
    if (props.rpe != null && (props.rpe < 1 || props.rpe > 10)) {
      throw new Error("El RPE va de 1 a 10");
    }

    return new WorkoutSet(
      reps,
      weight,
      props.rpe ?? null,
      props.duration_sec ?? null,
      props.distance_km ?? null,
      props.done ?? false,
      props.warmup ?? false,
    );
  }

  /** Serie que cuenta para volumen, récords y progresión. */
  get isEffective(): boolean {
    return this.done && !this.warmup;
  }

  get volume(): number {
    return this.isEffective ? this.reps * this.weight : 0;
  }

  /** 1RM estimado por Epley; 0 cuando no aplica (cardio, series vacías). */
  get estimatedOneRepMax(): number {
    if (!this.weight || !this.reps) return 0;
    return this.reps === 1 ? this.weight : this.weight * (1 + this.reps / 30);
  }

  markDone(done: boolean): WorkoutSet {
    return WorkoutSet.create({ ...this.toProps(), done });
  }

  toProps(): WorkoutSetProps {
    return {
      reps: this.reps,
      weight: this.weight,
      rpe: this.rpe,
      duration_sec: this.duration_sec,
      distance_km: this.distance_km,
      done: this.done,
      warmup: this.warmup,
    };
  }
}
