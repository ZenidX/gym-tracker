import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

export const POST = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const uid = String((await requireUser())._id);
  limit(`copy:${uid}`, 30, 60);
  return ok(await container().social.copyWorkout.execute(uid, (await ctx.params).id), 201);
});
