// Adaptador Mongoose del WorkoutRepositoryPort.
//
// Aquí, y solo aquí, se conocen los documentos: el mapeo entre el documento y
// el agregado vive en este fichero. El resto de la app habla de Workout.
//
// El volumen y las series se persisten porque las listas y las estadísticas los
// leen sin rehidratar el agregado, pero los escribe SIEMPRE el dominio.

import { Types } from "mongoose";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Workout as WorkoutModel } from "@/infrastructure/persistence/mongoose/models";
import { Comment, Like } from "@/infrastructure/persistence/mongoose/social-models";
import type {
  WorkoutListFilters,
  WorkoutRepositoryPort,
} from "@/application/ports/training/workout-repository-port";
import { Workout } from "@/domain/entities/training/workout";

type Doc = Record<string, unknown>;

function toDomain(doc: Doc): Workout {
  return Workout.reconstitute({
    id: String(doc._id),
    user_id: String(doc.userId),
    routine_id: doc.routineId ? String(doc.routineId) : null,
    day_name: (doc.dayName as string) ?? "",
    title: (doc.title as string) ?? "Entrenamiento",
    date: doc.date as Date,
    started_at: (doc.startedAt as Date) ?? (doc.date as Date),
    finished_at: (doc.finishedAt as Date) ?? null,
    duration_sec: (doc.durationSec as number) ?? 0,
    status: (doc.status as "activo" | "finalizado") ?? "activo",
    notes: (doc.notes as string) ?? "",
    exercises: ((doc.exercises ?? []) as Doc[]).map((e) => ({
      exercise_id: String(e.exerciseId),
      name: e.name as string,
      muscle_group: (e.muscleGroup as string) ?? "otro",
      rest_sec: (e.restSec as number) ?? 90,
      notes: (e.notes as string) ?? "",
      suggestion: (e.suggestion as string) ?? "",
      block: (e.block as string) ?? "",
      sets: ((e.sets ?? []) as Doc[]).map((s) => ({
        reps: (s.reps as number) ?? 0,
        weight: (s.weight as number) ?? 0,
        rpe: (s.rpe as number | null) ?? null,
        duration_sec: (s.durationSec as number | null) ?? null,
        distance_km: (s.distanceKm as number | null) ?? null,
        done: Boolean(s.done),
        warmup: Boolean(s.warmup),
      })),
    })),
  });
}

function toDocument(workout: Workout): Doc {
  const p = workout.toProps();
  return {
    userId: new Types.ObjectId(p.user_id),
    routineId: p.routine_id ? new Types.ObjectId(p.routine_id) : null,
    dayName: p.day_name,
    title: p.title,
    date: p.date,
    startedAt: p.started_at,
    finishedAt: p.finished_at,
    durationSec: p.duration_sec,
    status: p.status,
    notes: p.notes,
    exercises: p.exercises.map((e) => ({
      exerciseId: new Types.ObjectId(e.exercise_id),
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
        durationSec: s.duration_sec,
        distanceKm: s.distance_km,
        done: s.done,
        warmup: s.warmup,
      })),
    })),
    // Derivados del dominio, nunca del cliente.
    totalVolume: workout.totalVolume,
    totalSets: workout.totalSets,
  };
}

/**
 * Rehidrata omitiendo lo que el dominio rechaza. Un documento corrupto (por una
 * escritura antigua o un script) no debe tumbar una lista entera: se registra y
 * se salta. En cambio findById SÍ propaga, porque ahí el usuario pidió ESE.
 */
function toDomainSafe(doc: Doc): Workout | null {
  try {
    return toDomain(doc);
  } catch (err) {
    console.error("[workout-repository] documento inválido", String(doc._id), err);
    return null;
  }
}

export class MongooseWorkoutRepository implements WorkoutRepositoryPort {
  nextId(): string {
    return new Types.ObjectId().toString();
  }

  async findById(id: string, userId: string): Promise<Workout | null> {
    await dbConnect();
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await WorkoutModel.findOne({ _id: id, userId }).lean();
    return doc ? toDomain(doc as Doc) : null;
  }

  async findActive(userId: string): Promise<Workout | null> {
    await dbConnect();
    const doc = await WorkoutModel.findOne({ userId, status: "activo" }).lean();
    return doc ? toDomain(doc as Doc) : null;
  }

  async list(userId: string, filters: WorkoutListFilters = {}): Promise<Workout[]> {
    await dbConnect();
    const query: Record<string, unknown> = { userId };
    if (filters.status) query.status = filters.status;
    if (filters.since) query.date = { $gte: filters.since };

    const docs = await WorkoutModel.find(query)
      .sort({ date: -1 })
      .limit(filters.limit ?? 30)
      .lean();
    return docs.map((d) => toDomainSafe(d as Doc)).filter((w): w is Workout => w !== null);
  }

  async findRecentWithExercises(userId: string, exerciseIds: string[], limit: number): Promise<Workout[]> {
    await dbConnect();
    const docs = await WorkoutModel.find({
      userId,
      status: "finalizado",
      "exercises.exerciseId": { $in: exerciseIds },
    })
      .sort({ date: -1 })
      .limit(limit)
      .lean();
    return docs.map((d) => toDomainSafe(d as Doc)).filter((w): w is Workout => w !== null);
  }

  async save(workout: Workout): Promise<void> {
    await dbConnect();
    await WorkoutModel.updateOne({ _id: workout.id.value }, { $set: toDocument(workout) }, { upsert: true });
  }

  async delete(id: string, userId: string): Promise<boolean> {
    await dbConnect();
    if (!Types.ObjectId.isValid(id)) return false;
    const res = await WorkoutModel.deleteOne({ _id: id, userId });
    if (res.deletedCount === 0) return false;
    await Promise.all([Like.deleteMany({ workoutId: id }), Comment.deleteMany({ workoutId: id })]);
    return true;
  }
}
