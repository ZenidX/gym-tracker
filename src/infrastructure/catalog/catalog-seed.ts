import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, Routine, Workout } from "@/infrastructure/persistence/mongoose/models";
import catalog from "./catalog.json";
import { aliasesForSlug } from "@/infrastructure/catalog/exercise-media";

let seeded = false;

export type CatalogEntry = {
  slug: string;
  name: string;
  muscleGroup: string;
  secondaryGroups: string[];
  equipment: string;
  category: string;
  level: string | null;
  force: string | null;
  mechanic: string | null;
  isBodyweight: boolean;
  isCardio: boolean;
  images: string[];
  instructions: string[];
};

export const CATALOG = catalog as CatalogEntry[];

/**
 * Siembra el catálogo global (userId=null) desde free-exercise-db. Idempotente:
 * upsert por slug, así que ampliar `catalog.json` y reiniciar basta.
 *
 * Los 68 ejercicios del catálogo curado inicial (en español, sin slug) se
 * retiran cuando ya no los usa nadie; si alguno quedó referenciado en un
 * entrenamiento o rutina se conserva, porque borrarlo dejaría huérfano el
 * historial.
 */
/**
 * Subir esto fuerza una re-siembra: sin versión, un cambio de datos (alias,
 * clasificación) no se aplicaría nunca porque el número de ejercicios ya cuadra.
 */
export const CATALOG_VERSION = 2;

export async function ensureCatalog() {
  if (seeded) return;
  await dbConnect();

  const db = Exercise.db;
  const meta = await db.collection("meta").findOne({ _id: "catalog" as never });
  const globals = await Exercise.countDocuments({ userId: null, slug: { $ne: null } });

  if (globals < CATALOG.length || meta?.version !== CATALOG_VERSION) {
    // Lotes: 873 upserts de golpe hacen un bulkWrite innecesariamente grande.
    const SIZE = 200;
    for (let i = 0; i < CATALOG.length; i += SIZE) {
      await Exercise.bulkWrite(
        CATALOG.slice(i, i + SIZE).map((e) => ({
          updateOne: {
            filter: { userId: null, slug: e.slug },
            update: {
              $set: {
                name: e.name,
                aliases: aliasesForSlug(e.slug),
                muscleGroup: e.muscleGroup,
                secondaryGroups: e.secondaryGroups,
                equipment: e.equipment,
                category: e.category,
                level: e.level,
                force: e.force,
                mechanic: e.mechanic,
                instructions: e.instructions,
                isBodyweight: e.isBodyweight,
                isCardio: e.isCardio,
              },
              $setOnInsert: { userId: null, slug: e.slug },
            },
            upsert: true,
          },
        })),
      );
    }

    await retireLegacyCatalog();
    await db
      .collection("meta")
      .updateOne(
        { _id: "catalog" as never },
        { $set: { version: CATALOG_VERSION, count: CATALOG.length, updatedAt: new Date() } },
        { upsert: true },
      );
  }

  seeded = true;
}

/** Limpia el catálogo curado antiguo (sin slug) que no esté en uso. */
async function retireLegacyCatalog() {
  const legacy = await Exercise.find({ userId: null, slug: null }).select("_id name").lean();
  if (legacy.length === 0) return;

  const ids = legacy.map((e) => e._id);
  const [usedInWorkouts, usedInRoutines] = await Promise.all([
    Workout.distinct("exercises.exerciseId", { "exercises.exerciseId": { $in: ids } }),
    Routine.distinct("days.exercises.exerciseId", { "days.exercises.exerciseId": { $in: ids } }),
  ]);

  const used = new Set([...usedInWorkouts, ...usedInRoutines].map(String));
  const removable = ids.filter((id) => !used.has(String(id)));

  if (removable.length > 0) {
    await Exercise.deleteMany({ _id: { $in: removable } });
  }
}
