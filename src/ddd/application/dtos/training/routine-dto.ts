// DTOs del BC training para rutinas.

import type { Routine } from "@/ddd/domain/entities/training/routine";

export interface RoutineExerciseDto {
  exerciseId: string;
  name: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetWeight: number | null;
  restSec: number;
  notes: string;
  block: string;
}

export interface RoutineDayDto {
  id: string;
  name: string;
  exercises: RoutineExerciseDto[];
  warmup: { text: string; url: string }[];
}

export interface RoutineDto {
  id: string;
  name: string;
  description: string;
  daysPerWeek: number;
  days: RoutineDayDto[];
  active: boolean;
  includesRunning: boolean;
}

export function toRoutineDto(routine: Routine, activeRoutineId: string | null): RoutineDto {
  return {
    id: routine.id.value,
    name: routine.name,
    description: routine.description,
    daysPerWeek: routine.days_per_week,
    includesRunning: routine.includes_running,
    active: activeRoutineId === routine.id.value,
    days: routine.days.map((d) => ({
      id: d.id.value,
      name: d.name,
      exercises: d.exercises.map((e) => ({
        exerciseId: e.exercise_id.value,
        name: e.name,
        targetSets: e.target_sets,
        targetRepsMin: e.reps.min,
        targetRepsMax: e.reps.max,
        targetWeight: e.target_weight,
        restSec: e.rest_sec,
        notes: e.notes,
        block: e.block,
      })),
      warmup: d.warmup.map((s) => ({ ...s })),
    })),
  };
}
