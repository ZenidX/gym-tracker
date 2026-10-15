// Rango de repeticiones objetivo. Se ordena solo: un 12-8 mal metido en el
// editor de rutinas es un 8-12, no un rango imposible que rompa la progresión.

export class RepRange {
  private constructor(
    readonly min: number,
    readonly max: number,
  ) {}

  static of(min: number, max: number): RepRange {
    const lo = Math.max(1, Math.min(min || 8, max || 12));
    const hi = Math.max(min || 8, max || 12);
    if (hi > 100) throw new Error("Rango de repeticiones fuera de rango");
    return new RepRange(lo, hi);
  }

  contains(reps: number): boolean {
    return reps >= this.min && reps <= this.max;
  }

  get isAtTop(): (reps: number) => boolean {
    return (reps: number) => reps >= this.max;
  }

  toString(): string {
    return `${this.min}-${this.max}`;
  }
}
