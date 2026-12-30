import { requireUser } from "@/infrastructure/auth/auth";
import { handler, ok } from "@/infrastructure/http/api";
import { container } from "@/infrastructure/container";

export const GET = handler(async () => {
  const user = await requireUser();
  return ok(
    await container().training.listRoutines.execute({
      user_id: String(user._id),
      active_routine_id: user.activeRoutineId ? String(user.activeRoutineId) : null,
    }),
  );
});

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const body = await req.json();

  const created = await container().training.createRoutine.execute({
    user_id: String(user._id),
    name: body.name,
    description: body.description ?? "",
    days: body.days ?? [],
    includesRunning: body.includesRunning ?? false,
  });

  return ok(created, 201);
});
