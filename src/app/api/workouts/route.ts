// Borde HTTP del BC training: traduce petición → caso de uso → DTO.
// Ninguna regla vive aquí.

import { requireUser } from "@/infrastructure/auth/auth";
import { handler, ok } from "@/infrastructure/http/api";
import { container } from "@/infrastructure/container";

export const GET = handler(async (req: Request) => {
  const user = await requireUser();
  const url = new URL(req.url);

  const workouts = await container().training.listWorkouts.execute({
    user_id: String(user._id),
    status: (url.searchParams.get("status") as "activo" | "finalizado" | null) ?? undefined,
    limit: Number(url.searchParams.get("limit") ?? 30),
  });

  return ok(workouts);
});

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const body = await req.json().catch(() => ({}));

  const created = await container().training.startWorkout.execute({
    user_id: String(user._id),
    routine_id: body.routineId ?? null,
    day_id: body.dayId ?? null,
    day_index: body.dayIndex ?? null,
    title: body.title,
  });

  return ok(created, 201);
});
