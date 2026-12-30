// Adaptador Mongoose del ExerciseRepositoryPort (BC catalog visto desde fuera).

import { Types } from "mongoose";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise as ExerciseModel } from "@/infrastructure/persistence/mongoose/models";
import type {
  CatalogExercise,
  ExerciseRepositoryPort,
} from "@/application/ports/catalog/exercise-repository-port";

type Doc = Record<string, unknown>;

function toCatalog(doc: Doc): CatalogExercise {
  return {
    id: String(doc._id),
    name: doc.name as string,
    muscle_group: (doc.muscleGroup as string) ?? "otro",
    equipment: (doc.equipment as string) ?? "otro",
    is_bodyweight: Boolean(doc.isBodyweight),
    slug: (doc.slug as string) ?? null,
  };
}

export class MongooseExerciseRepository implements ExerciseRepositoryPort {
  async findByIds(ids: string[], userId: string): Promise<CatalogExercise[]> {
    await dbConnect();
    const valid = ids.filter((id) => Types.ObjectId.isValid(id));
    if (valid.length === 0) return [];

    const docs = await ExerciseModel.find({
      _id: { $in: valid },
      $or: [{ userId: null }, { userId }],
    }).lean();
    return docs.map((d) => toCatalog(d as Doc));
  }

  async findById(id: string, userId: string): Promise<CatalogExercise | null> {
    const [found] = await this.findByIds([id], userId);
    return found ?? null;
  }

  async findBySlug(slug: string): Promise<CatalogExercise | null> {
    await dbConnect();
    const doc = await ExerciseModel.findOne({ slug, userId: null }).lean();
    return doc ? toCatalog(doc as Doc) : null;
  }
}
