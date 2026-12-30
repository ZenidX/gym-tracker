// Puerto: catálogo de ejercicios (BC catalog), visto desde otros contextos.

export interface CatalogExercise {
  readonly id: string;
  readonly name: string;
  readonly muscle_group: string;
  readonly equipment: string;
  readonly is_bodyweight: boolean;
  readonly slug: string | null;
}

export interface ExerciseRepositoryPort {
  findByIds(ids: string[], userId: string): Promise<CatalogExercise[]>;
  findById(id: string, userId: string): Promise<CatalogExercise | null>;
  /** Ejercicio del catálogo global, por su slug. */
  findBySlug(slug: string): Promise<CatalogExercise | null>;
}
