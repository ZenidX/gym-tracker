import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Workout, BodyLog } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok } from "@/infrastructure/http/api";
import { bestE1RM, setsVolume } from "@/domain/services/training/set-metrics";
import { daysAgo, startOfWeek, weekKey } from "@/domain/services/shared/week";

type SetRow = { reps: number; weight: number; done: boolean; warmup: boolean };
type ExRow = { exerciseId: unknown; name: string; muscleGroup: string; sets: SetRow[] };

export const GET = handler(async () => {
  const user = await requireUser();
  await dbConnect();

  const since = daysAgo(365);
  const workouts = await Workout.find({
    userId: user._id,
    status: "finalizado",
    date: { $gte: since },
  })
    .sort({ date: 1 })
    .lean();

  const last30 = daysAgo(30).getTime();
  const last7 = daysAgo(7).getTime();

  let volume30 = 0;
  let sets30 = 0;
  let count30 = 0;
  let count7 = 0;
  let minutes30 = 0;

  // Volumen por semana (últimas 12)
  const weekVolume = new Map<string, { volume: number; sets: number; workouts: number }>();
  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i * 7);
    weekVolume.set(weekKey(d), { volume: 0, sets: 0, workouts: 0 });
  }

  // Series por grupo muscular (últimos 30 días)
  const muscleSets = new Map<string, number>();

  // Récords por ejercicio
  const prs = new Map<string, { name: string; bestE1RM: number; bestWeight: number; bestReps: number; date: Date }>();

  for (const w of workouts) {
    const t = new Date(w.date).getTime();
    const exercises = (w.exercises ?? []) as unknown as ExRow[];
    const allSets = exercises.flatMap((e) => e.sets ?? []);
    const vol = setsVolume(allSets);
    const workingSets = allSets.filter((s) => s.done && !s.warmup).length;

    const wk = weekKey(new Date(w.date));
    const bucket = weekVolume.get(wk);
    if (bucket) {
      bucket.volume += vol;
      bucket.sets += workingSets;
      bucket.workouts += 1;
    }

    if (t >= last30) {
      volume30 += vol;
      sets30 += workingSets;
      count30 += 1;
      minutes30 += (w.durationSec ?? 0) / 60;
      for (const e of exercises) {
        const done = (e.sets ?? []).filter((s) => s.done && !s.warmup).length;
        if (done > 0) muscleSets.set(e.muscleGroup || "otro", (muscleSets.get(e.muscleGroup || "otro") ?? 0) + done);
      }
    }
    if (t >= last7) count7 += 1;

    for (const e of exercises) {
      const id = String(e.exerciseId);
      const e1 = bestE1RM(e.sets ?? []);
      const heaviest = (e.sets ?? [])
        .filter((s) => s.done && !s.warmup)
        .reduce((max, s) => (s.weight > max.weight ? s : max), { weight: 0, reps: 0 } as SetRow);
      const prev = prs.get(id);
      if (!prev || e1 > prev.bestE1RM) {
        prs.set(id, {
          name: e.name,
          bestE1RM: Math.round(e1 * 10) / 10,
          bestWeight: heaviest.weight,
          bestReps: heaviest.reps,
          date: w.date as Date,
        });
      }
    }
  }

  // Racha de semanas consecutivas con al menos un entrenamiento
  const trainedWeeks = new Set(workouts.map((w) => weekKey(new Date(w.date))));
  let streak = 0;
  const cursor = startOfWeek(new Date());
  while (trainedWeeks.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }

  const bodyLogs = await BodyLog.find({ userId: user._id, weightKg: { $ne: null } })
    .sort({ date: 1 })
    .limit(400)
    .lean();

  return ok({
    summary: {
      workouts7: count7,
      workouts30: count30,
      volume30: Math.round(volume30),
      sets30,
      minutes30: Math.round(minutes30),
      streakWeeks: streak,
      totalWorkouts: workouts.length,
    },
    weeks: [...weekVolume.entries()].map(([week, v]) => ({
      week,
      label: new Date(week).toLocaleDateString("es-ES", { day: "2-digit", month: "short" }),
      ...v,
      volume: Math.round(v.volume),
    })),
    muscles: [...muscleSets.entries()]
      .map(([muscleGroup, sets]) => ({ muscleGroup, sets }))
      .sort((a, b) => b.sets - a.sets),
    prs: [...prs.entries()]
      .map(([exerciseId, p]) => ({ exerciseId, ...p }))
      .sort((a, b) => b.bestE1RM - a.bestE1RM)
      .slice(0, 15),
    bodyWeight: bodyLogs.map((b) => ({ date: b.date, weightKg: b.weightKg, bodyFatPct: b.bodyFatPct })),
  });
});
