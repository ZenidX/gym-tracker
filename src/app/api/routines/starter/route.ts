import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

export const POST = handler(async () => {
  const user = await requireUser();
  return ok(await container().training.startWithPlan.execute({ user_id: String(user._id) }), 201);
});
