// DTOs de salida del BC training. La API nunca devuelve entidades: devuelve
// esto, que es lo que el front puede consumir sin conocer el dominio.

import type { Workout } from "@/ddd/domain/entities/training/workout";

export interface WorkoutSetDto {
  reps: number;
  weight: number;
  rpe: number | null;
  done: boolean;
  warmup: boolean;
}

export interface WorkoutExerciseDto {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  restSec: number;
  notes: string;
  suggestion: string;
  block: string;
  sets: WorkoutSetDto[];
}

export interface WorkoutDto {
  id: string;
  title: string;
  dayName: string;
  routineId: string | null;
  date: string;
  startedAt: string;
  finishedAt: string | null;
  durationSec: number;
  status: "activo" | "finalizado";
  notes: string;
  totalVolume: number;
  totalSets: number;
  exercises: WorkoutExerciseDto[];
}

export interface WorkoutSummaryDto {
  id: string;
  title: string;
  dayName: string;
  date: string;
  status: "activo" | "finalizado";
  durationSec: number;
  totalVolume: number;
  totalSets: number;
  exerciseCount: number;
  exerciseNames: string[];
}

export function toWorkoutDto(w: Workout): WorkoutDto {
  return {
    id: w.id.value,
    title: w.title,
    dayName: w.day_name,
    routineId: w.routine_id?.value ?? null,
    date: w.date.toISOString(),
    startedAt: w.started_at.toISOString(),
    finishedAt: w.finished_at?.toISOString() ?? null,
    durationSec: w.duration_sec,
    status: w.status,
    notes: w.notes,
    totalVolume: w.totalVolume,
    totalSets: w.totalSets,
    exercises: w.exercises.map((e) => ({
      exerciseId: e.exercise_id.value,
      name: e.name,
      muscleGroup: e.muscle_group,
      restSec: e.rest_sec,
      notes: e.notes,
      suggestion: e.suggestion,
      block: e.block,
      sets: e.sets.map((s) => ({
        reps: s.reps,
        weight: s.weight,
        rpe: s.rpe,
        done: s.done,
        warmup: s.warmup,
      })),
    })),
  };
}

export function toWorkoutSummaryDto(w: Workout): WorkoutSummaryDto {
  return {
    id: w.id.value,
    title: w.title,
    dayName: w.day_name,
    date: w.date.toISOString(),
    status: w.status,
    durationSec: w.duration_sec,
    totalVolume: w.totalVolume,
    totalSets: w.totalSets,
    exerciseCount: w.exercises.length,
    exerciseNames: w.exercises.map((e) => e.name),
  };
}
