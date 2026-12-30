import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, Workout } from "@/infrastructure/persistence/mongoose/models";
import { cuesForSlug, imagesFor, imagesForSlug } from "@/infrastructure/catalog/exercise-media";
import { bestE1RM, setsVolume } from "@/domain/services/training/set-metrics";
import { round } from "@/infrastructure/ui/format";
import { handler, ok, fail } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ id: string }> };

type SetRow = { reps: number; weight: number; done: boolean; warmup: boolean };

/**
 * Ficha completa para la hoja que se abre DENTRO de la sesión: durante un
 * entrenamiento no se puede navegar a otra página, porque se pierde el sitio.
 */
export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await dbConnect();

  const ex = await Exercise.findOne({ _id: id, $or: [{ userId: null }, { userId: user._id }] }).lean();
  if (!ex) return fail("Ejercicio no encontrado", 404);

  const workouts = await Workout.find({
    userId: user._id,
    status: "finalizado",
    "exercises.exerciseId": id,
  })
    .sort({ date: -1 })
    .limit(5)
    .lean();

  const history = workouts.flatMap((w) => {
    const hit = (w.exercises ?? []).find(
      (e: { exerciseId: unknown }) => String(e.exerciseId) === id,
    ) as { sets: SetRow[] } | undefined;
    const done = (hit?.sets ?? []).filter((s) => s.done && !s.warmup);
    if (done.length === 0) return [];
    const top = done.reduce((m, s) => (s.weight > m.weight ? s : m), done[0]);
    return [
      {
        date: w.date,
        sets: done.length,
        volume: Math.round(setsVolume(done)),
        top: `${top.weight} kg × ${top.reps}`,
        e1rm: round(bestE1RM(done)),
      },
    ];
  });

  return ok({
    id: String(ex._id),
    name: ex.name,
    muscleGroup: ex.muscleGroup,
    secondaryGroups: ex.secondaryGroups ?? [],
    equipment: ex.equipment,
    category: ex.category ?? null,
    level: ex.level ?? null,
    mechanic: ex.mechanic ?? null,
    images: ex.slug ? imagesForSlug(ex.slug) : imagesFor(ex.name),
    cues: ex.slug ? cuesForSlug(ex.slug) : [],
    instructions: ex.instructions ?? [],
    history,
  });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await dbConnect();

  // Solo se pueden borrar los ejercicios propios; el catálogo global es fijo.
  const res = await Exercise.deleteOne({ _id: id, userId: user._id });
  if (res.deletedCount === 0) return fail("No se puede borrar ese ejercicio", 404);
  return ok({ ok: true });
});
