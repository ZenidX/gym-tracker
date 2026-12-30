import { z } from "zod";
import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, Routine } from "@/infrastructure/persistence/mongoose/models";
import { ensureCatalog } from "@/infrastructure/catalog/catalog-seed";
import { handler, ok, fail } from "@/infrastructure/http/api";
import { toCatalogName } from "@/infrastructure/hevy/hevy-catalog-map";

const Body = z.object({
  name: z.string().min(2).max(80).default("Rutina de Hevy"),
  days: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        exercises: z.array(
          z.object({
            name: z.string().min(1).max(120),
            targetSets: z.number().min(1).max(20),
            targetRepsMin: z.number().min(1).max(100),
            targetRepsMax: z.number().min(1).max(100),
            targetWeight: z.number().min(0).max(2000).nullable(),
          }),
        ),
      }),
    )
    .min(1)
    .max(14),
});

/** Crea una rutina a partir de los días reconstruidos del histórico de Hevy. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();
  await ensureCatalog();

  const days = parsed.data.days.map((d) => ({
    ...d,
    exercises: d.exercises.map((e) => ({ ...e, name: toCatalogName(e.name) })),
  }));

  const names = [...new Set(days.flatMap((d) => d.exercises.map((e) => e.name)))];
  const catalog = await Exercise.find({
    name: { $in: names },
    $or: [{ userId: null }, { userId: user._id }],
  }).lean();
  const byName = new Map(catalog.map((e) => [e.name.toLowerCase(), e]));

  const unknown = names.filter((n) => !byName.has(n.toLowerCase()));
  if (unknown.length > 0) {
    return fail(`Importa primero los entrenamientos: faltan ${unknown.length} ejercicios`, 409);
  }

  const routine = await Routine.create({
    userId: user._id,
    name: parsed.data.name,
    description: "Reconstruida desde el historial de Hevy",
    daysPerWeek: days.length,
    days: days.map((d) => ({
      name: d.name,
      exercises: d.exercises.map((e) => {
        const cat = byName.get(e.name.toLowerCase())!;
        return {
          exerciseId: cat._id,
          name: cat.name,
          targetSets: e.targetSets,
          targetRepsMin: Math.min(e.targetRepsMin, e.targetRepsMax),
          targetRepsMax: Math.max(e.targetRepsMin, e.targetRepsMax),
          targetWeight: e.targetWeight,
          restSec: 90,
          notes: "",
        };
      }),
    })),
  });

  return ok({ id: String(routine._id) }, 201);
});
