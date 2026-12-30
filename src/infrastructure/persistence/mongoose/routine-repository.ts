// Adaptador Mongoose del RoutineRepositoryPort.
//
// Genera el id de cada día al guardar si le falta. Esa es la red que evita
// repetir el fallo de los días sin identidad: pase por donde pase una rutina,
// sale de aquí con todos sus días identificables.

import { Types } from "mongoose";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Routine as RoutineModel } from "@/infrastructure/persistence/mongoose/models";
import type { RoutineRepositoryPort } from "@/application/ports/training/routine-repository-port";
import { Routine } from "@/domain/entities/training/routine";

type Doc = Record<string, unknown>;

function toDomain(doc: Doc): Routine {
  return Routine.reconstitute({
    id: String(doc._id),
    user_id: String(doc.userId),
    name: (doc.name as string) ?? "Rutina",
    description: (doc.description as string) ?? "",
    days_per_week: (doc.daysPerWeek as number) ?? 3,
    archived: Boolean(doc.archived),
    includes_running: Boolean(doc.includesRunning),
    days: ((doc.days ?? []) as Doc[]).map((d) => ({
      // Un día sin _id no puede existir en el dominio: se le da uno aquí, en
      // el borde, en vez de dejar que reviente la pantalla del gimnasio.
      id: d._id ? String(d._id) : new Types.ObjectId().toString(),
      name: (d.name as string) ?? "Día",
      exercises: ((d.exercises ?? []) as Doc[]).map((e) => ({
        exercise_id: String(e.exerciseId),
        name: e.name as string,
        target_sets: (e.targetSets as number) ?? 3,
        target_reps_min: (e.targetRepsMin as number) ?? 8,
        target_reps_max: (e.targetRepsMax as number) ?? 12,
        target_weight: (e.targetWeight as number | null) ?? null,
        rest_sec: (e.restSec as number) ?? 90,
        notes: (e.notes as string) ?? "",
        block: (e.block as string) ?? "",
      })),
      warmup: ((d.warmup ?? []) as Doc[]).map((s) => ({
        text: (s.text as string) ?? "",
        url: (s.url as string) ?? "",
      })),
    })),
  });
}

function toDocument(routine: Routine): Doc {
  const p = routine.toProps();
  return {
    userId: new Types.ObjectId(p.user_id),
    name: p.name,
    description: p.description,
    daysPerWeek: p.days_per_week,
    archived: p.archived,
    includesRunning: p.includes_running,
    days: p.days.map((d) => ({
      _id: new Types.ObjectId(d.id),
      name: d.name,
      exercises: d.exercises.map((e) => ({
        exerciseId: new Types.ObjectId(e.exercise_id),
        name: e.name,
        targetSets: e.target_sets,
        targetRepsMin: e.target_reps_min,
        targetRepsMax: e.target_reps_max,
        targetWeight: e.target_weight,
        restSec: e.rest_sec,
        notes: e.notes,
        block: e.block,
      })),
      warmup: d.warmup ?? [],
    })),
  };
}

export class MongooseRoutineRepository implements RoutineRepositoryPort {
  nextId(): string {
    return new Types.ObjectId().toString();
  }

  nextDayId(): string {
    return new Types.ObjectId().toString();
  }

  async findById(id: string, userId: string): Promise<Routine | null> {
    await dbConnect();
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await RoutineModel.findOne({ _id: id, userId }).lean();
    return doc ? toDomain(doc as Doc) : null;
  }

  async list(userId: string, opts: { includeArchived?: boolean } = {}): Promise<Routine[]> {
    await dbConnect();
    const query: Record<string, unknown> = { userId };
    if (!opts.includeArchived) query.archived = false;

    const docs = await RoutineModel.find(query).sort({ updatedAt: -1 }).lean();
    return docs.map((d) => toDomain(d as Doc));
  }

  async save(routine: Routine): Promise<void> {
    await dbConnect();
    await RoutineModel.updateOne({ _id: routine.id.value }, { $set: toDocument(routine) }, { upsert: true });
  }

  async delete(id: string, userId: string): Promise<boolean> {
    await dbConnect();
    if (!Types.ObjectId.isValid(id)) return false;
    const res = await RoutineModel.deleteOne({ _id: id, userId });
    return res.deletedCount > 0;
  }
}
