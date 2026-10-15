import { requireUser } from "@/lib/auth";
import { handler, ok } from "@/lib/api";
import { container } from "@/ddd/infrastructure/container";

export const GET = handler(async () => {
  const user = await requireUser();
  return ok(await container().training.getActiveWorkout.execute({ user_id: String(user._id) }));
});
