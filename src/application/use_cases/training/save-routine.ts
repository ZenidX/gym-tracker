// Use cases de rutinas (BC training): crear, editar y borrar.
//
// El id de cada día lo pone SIEMPRE el repositorio cuando falta, así que una
// rutina creada por aquí nunca puede tener días sin identidad.

import { z } from "zod";
import { NotFoundError, ValidationError } from "@/application/errors";
import type { RoutineRepositoryPort } from "@/application/ports/training/routine-repository-port";
import { Routine } from "@/domain/entities/training/routine";
import { toRoutineDto, type RoutineDto } from "@/application/dtos/training/routine-dto";

const ExerciseSchema = z.object({
  exerciseId: z.string(),
  name: z.string(),
  targetSets: z.number().min(1).max(20).default(3),
  targetRepsMin: z.number().min(1).max(100).default(8),
  targetRepsMax: z.number().min(1).max(100).default(12),
  targetWeight: z.number().min(0).max(1000).nullable().default(null),
  restSec: z.number().min(0).max(900).default(90),
  notes: z.string().max(300).default(""),
  block: z.string().max(40).default(""),
});

const DaySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(60),
  exercises: z.array(ExerciseSchema).max(40).default([]),
  warmup: z
    .array(
      z.object({
        text: z.string().min(1).max(200),
        // Acaba en un href: solo http(s), nunca javascript:.
        url: z.string().regex(/^(https?:\/\/\S+)?$/).max(300).default(""),
      }),
    )
    .max(20)
    .default([]),
});

export const CreateRoutineInputSchema = z.object({
  user_id: z.string(),
  name: z.string().min(2).max(80),
  description: z.string().max(500).default(""),
  days: z.array(DaySchema).max(14).default([]),
  includesRunning: z.boolean().default(false),
});

export class CreateRoutineUseCase {
  constructor(private readonly deps: { routineRepo: RoutineRepositoryPort }) {}

  async execute(input: z.input<typeof CreateRoutineInputSchema>): Promise<{ id: string }> {
    const parsed = CreateRoutineInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0].message,
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const data = parsed.data;

    const routine = Routine.create({
      id: this.deps.routineRepo.nextId(),
      user_id: data.user_id,
      name: data.name,
      description: data.description,
      days_per_week: Math.max(1, data.days.length),
      archived: false,
      includes_running: data.includesRunning,
      days: data.days.map((d) => ({
        id: d.id ?? this.deps.routineRepo.nextDayId(),
        name: d.name,
        exercises: d.exercises.map((e) => ({
          exercise_id: e.exerciseId,
          name: e.name,
          target_sets: e.targetSets,
          target_reps_min: e.targetRepsMin,
          target_reps_max: e.targetRepsMax,
          target_weight: e.targetWeight,
          rest_sec: e.restSec,
          notes: e.notes,
          block: e.block,
        })),
        warmup: d.warmup,
      })),
    });

    await this.deps.routineRepo.save(routine);
    return { id: routine.id.value };
  }
}

export const UpdateRoutineInputSchema = z.object({
  user_id: z.string(),
  routine_id: z.string(),
  name: z.string().min(2).max(80).optional(),
  description: z.string().max(500).optional(),
  days: z.array(DaySchema).max(14).optional(),
  includesRunning: z.boolean().optional(),
});

export class UpdateRoutineUseCase {
  constructor(private readonly deps: { routineRepo: RoutineRepositoryPort }) {}

  async execute(input: z.input<typeof UpdateRoutineInputSchema>): Promise<{ ok: true }> {
    const parsed = UpdateRoutineInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.issues[0].message,
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const data = parsed.data;

    const routine = await this.deps.routineRepo.findById(data.routine_id, data.user_id);
    if (!routine) throw new NotFoundError("Rutina no encontrada");

    if (data.name !== undefined) routine.rename(data.name);
    if (data.description !== undefined) routine.describe(data.description);

    if (data.includesRunning !== undefined) routine.alternateWithRunning(data.includesRunning);

    if (data.days !== undefined) {
      routine.replaceDays(
        data.days.map((d) => ({
          // Conserva el id del día si viene; si no, uno nuevo. Nunca vacío.
          id: d.id ?? this.deps.routineRepo.nextDayId(),
          name: d.name,
          exercises: d.exercises.map((e) => ({
            exercise_id: e.exerciseId,
            name: e.name,
            target_sets: e.targetSets,
            target_reps_min: e.targetRepsMin,
            target_reps_max: e.targetRepsMax,
            target_weight: e.targetWeight,
            rest_sec: e.restSec,
            notes: e.notes,
            block: e.block,
          })),
          warmup: d.warmup,
        })),
      );
    }

    await this.deps.routineRepo.save(routine);
    return { ok: true };
  }
}

export class GetRoutineUseCase {
  constructor(private readonly deps: { routineRepo: RoutineRepositoryPort }) {}

  async execute(input: {
    user_id: string;
    routine_id: string;
    active_routine_id: string | null;
  }): Promise<RoutineDto> {
    const routine = await this.deps.routineRepo.findById(input.routine_id, input.user_id);
    if (!routine) throw new NotFoundError("Rutina no encontrada");
    return toRoutineDto(routine, input.active_routine_id);
  }
}

export class ListRoutinesUseCase {
  constructor(private readonly deps: { routineRepo: RoutineRepositoryPort }) {}

  async execute(input: { user_id: string; active_routine_id: string | null }): Promise<RoutineDto[]> {
    const routines = await this.deps.routineRepo.list(input.user_id);
    return routines.map((r) => toRoutineDto(r, input.active_routine_id));
  }
}

export class DeleteRoutineUseCase {
  constructor(private readonly deps: { routineRepo: RoutineRepositoryPort }) {}

  async execute(input: { user_id: string; routine_id: string }): Promise<{ ok: true }> {
    const borrada = await this.deps.routineRepo.delete(input.routine_id, input.user_id);
    if (!borrada) throw new NotFoundError("Rutina no encontrada");
    return { ok: true };
  }
}
