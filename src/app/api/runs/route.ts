import { requireUser } from "@/infrastructure/auth/auth";
import { handler, ok } from "@/infrastructure/http/api";
import { container } from "@/infrastructure/container";

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const body = await req.json();

  const created = await container().training.logRun.execute({
    user_id: String(user._id),
    day: body.day,
    duration_sec: body.durationSec,
    completed: body.completed,
    effort: body.effort ?? null,
    test_sec: body.testSec ?? null,
    notes: body.notes ?? "",
  });

  return ok(created, 201);
});
