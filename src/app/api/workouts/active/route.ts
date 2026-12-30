import { requireUser } from "@/infrastructure/auth/auth";
import { handler, ok } from "@/infrastructure/http/api";
import { container } from "@/infrastructure/container";

export const GET = handler(async () => {
  const user = await requireUser();
  return ok(await container().training.getActiveWorkout.execute({ user_id: String(user._id) }));
});
