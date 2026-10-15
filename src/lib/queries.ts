import { dbConnect } from "./db";
import { Workout, Routine, BodyLog } from "./models";
import { daysAgo, startOfWeek, weekKey } from "./utils";

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;

export async function getDashboard(userId: string, activeRoutineId: string | null) {
  await dbConnect();

  const weekStart = startOfWeek(new Date());

  const [active, recent, weekWorkouts, monthWorkouts, routine, lastBody] = await Promise.all([
    Workout.findOne({ userId, status: "activo" }).lean(),
    Workout.find({ userId, status: "finalizado" }).sort({ date: -1 }).limit(4).lean(),
    Workout.find({ userId, status: "finalizado", date: { $gte: weekStart } }).lean(),
    Workout.find({ userId, status: "finalizado", date: { $gte: daysAgo(30) } }).lean(),
    activeRoutineId ? Routine.findOne({ _id: activeRoutineId, userId }).lean() : null,
    BodyLog.findOne({ userId, weightKg: { $ne: null } }).sort({ date: -1 }).lean(),
  ]);

  const allTime = await Workout.find({ userId, status: "finalizado" })
    .select("date")
    .sort({ date: -1 })
    .limit(400)
    .lean();

  const trainedWeeks = new Set(allTime.map((w) => weekKey(new Date(w.date))));
  let streak = 0;
  const cursor = startOfWeek(new Date());
  while (trainedWeeks.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }

  return {
    active: active
      ? { id: String(active._id), title: active.title, startedAt: (active.startedAt as Date).toISOString() }
      : null,
    routine: routine
      ? {
          id: String(routine._id),
          name: routine.name,
          days: (routine.days ?? []).map((d: Record<string, unknown>) => ({
            id: String(d._id),
            name: d.name as string,
            count: (d.exercises as unknown[]).length,
          })),
        }
      : null,
    recent: recent.map((w) => ({
      id: String(w._id),
      title: w.title,
      date: (w.date as Date).toISOString(),
      totalVolume: w.totalVolume,
      totalSets: w.totalSets,
      durationSec: w.durationSec,
    })),
    stats: {
      week: weekWorkouts.length,
      weekVolume: weekWorkouts.reduce((a, w) => a + (w.totalVolume ?? 0), 0),
      month: monthWorkouts.length,
      monthSets: monthWorkouts.reduce((a, w) => a + (w.totalSets ?? 0), 0),
      streak,
      lastWeight: lastBody?.weightKg ?? null,
      lastWeightDate: lastBody ? (lastBody.date as Date).toISOString() : null,
    },
  };
}
