import { requireAdmin } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { BodyLog, Exercise, Routine, User, Workout } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok } from "@/infrastructure/http/api";

export const GET = handler(async () => {
  await requireAdmin();
  await dbConnect();

  const users = await User.find().sort({ createdAt: 1 }).lean();
  const ids = users.map((u) => u._id);

  // Un agregado por colección en vez de N consultas por usuario.
  const [workouts, routines, bodylogs, exercises] = await Promise.all([
    Workout.aggregate([
      { $match: { userId: { $in: ids }, status: "finalizado" } },
      { $group: { _id: "$userId", count: { $sum: 1 }, last: { $max: "$date" }, volume: { $sum: "$totalVolume" } } },
    ]),
    Routine.aggregate([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
    BodyLog.aggregate([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
    Exercise.aggregate([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
  ]);

  const byId = <T extends { _id: unknown }>(rows: T[]) => new Map(rows.map((r) => [String(r._id), r]));
  const w = byId(workouts);
  const r = byId(routines);
  const b = byId(bodylogs);
  const e = byId(exercises);

  return ok(
    users.map((u) => {
      const id = String(u._id);
      return {
        id,
        name: u.name,
        email: u.email,
        role: u.role ?? "user",
        createdAt: u.createdAt,
        workouts: w.get(id)?.count ?? 0,
        lastWorkout: w.get(id)?.last ?? null,
        volume: Math.round(w.get(id)?.volume ?? 0),
        routines: r.get(id)?.count ?? 0,
        bodyLogs: b.get(id)?.count ?? 0,
        customExercises: e.get(id)?.count ?? 0,
      };
    }),
  );
});
