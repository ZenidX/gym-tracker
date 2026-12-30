import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Workout } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok, fail } from "@/infrastructure/http/api";
import { bestE1RM, setsVolume } from "@/domain/services/training/set-metrics";

type SetRow = { reps: number; weight: number; done: boolean; warmup: boolean };

/** Histórico de un ejercicio: sirve para la gráfica y para prellenar la sesión. */
export const GET = handler(async (req: Request) => {
  const user = await requireUser();
  const url = new URL(req.url);
  const exerciseId = url.searchParams.get("id");
  if (!exerciseId) return fail("Falta el parámetro id", 422);

  await dbConnect();
  const workouts = await Workout.find({
    userId: user._id,
    status: "finalizado",
    "exercises.exerciseId": exerciseId,
  })
    .sort({ date: 1 })
    .limit(300)
    .lean();

  const points = workouts.flatMap((w) => {
    const ex = (w.exercises ?? []).find(
      (e: { exerciseId: unknown }) => String(e.exerciseId) === exerciseId,
    ) as { name: string; sets: SetRow[] } | undefined;
    if (!ex) return [];
    const done = (ex.sets ?? []).filter((s) => s.done && !s.warmup);
    if (done.length === 0) return [];
    const heaviest = done.reduce((m, s) => (s.weight > m.weight ? s : m), done[0]);
    return [
      {
        workoutId: String(w._id),
        date: w.date,
        name: ex.name,
        volume: Math.round(setsVolume(done)),
        sets: done.length,
        topWeight: heaviest.weight,
        topReps: heaviest.reps,
        e1rm: Math.round(bestE1RM(done) * 10) / 10,
      },
    ];
  });

  const last = points.at(-1) ?? null;
  const lastSets = last
    ? ((workouts.find((w) => String(w._id) === last.workoutId)?.exercises ?? []).find(
        (e: { exerciseId: unknown }) => String(e.exerciseId) === exerciseId,
      ) as { sets: SetRow[] } | undefined)?.sets ?? []
    : [];

  return ok({
    points,
    last,
    lastSets: lastSets.filter((s) => s.done && !s.warmup).map((s) => ({ reps: s.reps, weight: s.weight })),
    best: points.reduce((m, p) => (p.e1rm > m ? p.e1rm : m), 0),
  });
});
