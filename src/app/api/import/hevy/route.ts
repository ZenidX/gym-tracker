import { z } from "zod";
import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, Workout } from "@/infrastructure/persistence/mongoose/models";
import { ensureCatalog } from "@/infrastructure/catalog/catalog-seed";
import { handler, ok, fail } from "@/infrastructure/http/api";
import { setsVolume, countWorkingSets } from "@/domain/services/training/set-metrics";
import { container } from "@/infrastructure/container";
import { toCatalogName } from "@/infrastructure/hevy/hevy-catalog-map";

const SetIn = z.object({
  reps: z.number().min(0).max(1000),
  weight: z.number().min(0).max(2000),
  rpe: z.number().min(1).max(10).nullable(),
  warmup: z.boolean(),
  distanceKm: z.number().nullable(),
  durationSec: z.number().nullable(),
});

const Body = z.object({
  workouts: z
    .array(
      z.object({
        title: z.string().max(120),
        startedAt: z.string(),
        finishedAt: z.string().nullable(),
        durationSec: z.number().min(0),
        notes: z.string().max(2000),
        exercises: z.array(
          z.object({
            name: z.string().min(1).max(120),
            notes: z.string().max(500),
            sets: z.array(SetIn),
          }),
        ),
      }),
    )
    .max(200),
});

/**
 * Importa un lote de entrenamientos de Hevy. Idempotente por (usuario, fecha de
 * inicio): re-subir el mismo CSV no duplica nada.
 */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();
  await ensureCatalog();

  // El cliente manda los nombres del catálogo curado en español; el catálogo
  // vivo son los del dataset en inglés.
  const workouts = parsed.data.workouts.map((w) => ({
    ...w,
    exercises: w.exercises.map((e) => ({ ...e, name: toCatalogName(e.name) })),
  }));

  // 1. Resolver ejercicios: los del catálogo por nombre, y crear como propios
  //    los que Hevy tenga y aquí no existan.
  const names = [...new Set(workouts.flatMap((w) => w.exercises.map((e) => e.name)))];
  const existing = await Exercise.find({
    name: { $in: names },
    $or: [{ userId: null }, { userId: user._id }],
  }).lean();

  const byName = new Map(existing.map((e) => [e.name.toLowerCase(), e]));
  const missing = names.filter((n) => !byName.has(n.toLowerCase()));

  let created = 0;
  if (missing.length > 0) {
    const docs = await Exercise.insertMany(
      missing.map((name) => ({
        userId: user._id,
        name,
        muscleGroup: "cuerpo completo",
        equipment: "otro",
        notes: "Importado de Hevy",
      })),
    );
    created = docs.length;
    for (const d of docs) byName.set(d.name.toLowerCase(), d);
  }

  // 2. Saltar los que ya estén importados.
  const starts = workouts.map((w) => new Date(w.startedAt));
  const already = await Workout.find({ userId: user._id, startedAt: { $in: starts } })
    .select("startedAt")
    .lean();
  const seen = new Set(already.map((w) => new Date(w.startedAt).getTime()));

  const toInsert = workouts
    .filter((w) => !seen.has(new Date(w.startedAt).getTime()))
    .map((w) => {
      const exercises = w.exercises.map((e) => {
        const cat = byName.get(e.name.toLowerCase())!;
        return {
          exerciseId: cat._id,
          name: cat.name,
          muscleGroup: cat.muscleGroup,
          restSec: 90,
          notes: e.notes,
          suggestion: "",
          sets: e.sets.map((s) => ({ ...s, done: true })),
        };
      });

      const allSets = exercises.flatMap((e) => e.sets);
      return {
        userId: user._id,
        title: w.title,
        date: new Date(w.startedAt),
        startedAt: new Date(w.startedAt),
        finishedAt: w.finishedAt ? new Date(w.finishedAt) : null,
        durationSec: w.durationSec,
        status: "finalizado",
        notes: w.notes,
        exercises,
        totalVolume: Math.round(setsVolume(allSets)),
        totalSets: countWorkingSets(allSets),
      };
    });

  if (toInsert.length > 0) {
    await Workout.insertMany(toInsert);
    if (user.activeRoutineId) {
      await container().training.alignHistory.execute({
        user_id: String(user._id),
        routine_id: String(user.activeRoutineId),
      });
    }
  }

  return ok({
    imported: toInsert.length,
    duplicates: workouts.length - toInsert.length,
    exercisesCreated: created,
  });
});
