// Puerto: repositorio de sesiones (BC training).
// El dominio pide sesiones; quién las guarda (Mongo hoy) es asunto de infra.

import type { Workout } from "@/ddd/domain/entities/training/workout";

export interface WorkoutListFilters {
  readonly status?: "activo" | "finalizado";
  readonly since?: Date;
  readonly limit?: number;
}

export interface WorkoutRepositoryPort {
  nextId(): string;
  findById(id: string, userId: string): Promise<Workout | null>;
  findActive(userId: string): Promise<Workout | null>;
  list(userId: string, filters?: WorkoutListFilters): Promise<Workout[]>;

  /** Sesiones finalizadas que contienen alguno de esos ejercicios, recientes primero. */
  findRecentWithExercises(userId: string, exerciseIds: string[], limit: number): Promise<Workout[]>;

  save(workout: Workout): Promise<void>;
  delete(id: string, userId: string): Promise<boolean>;
}
