// Puerto: repositorio de rutinas (BC training).

import type { Routine } from "@/ddd/domain/entities/training/routine";

export interface RoutineRepositoryPort {
  nextId(): string;
  nextDayId(): string;
  findById(id: string, userId: string): Promise<Routine | null>;
  list(userId: string, opts?: { includeArchived?: boolean }): Promise<Routine[]>;
  save(routine: Routine): Promise<void>;
  delete(id: string, userId: string): Promise<boolean>;
}
