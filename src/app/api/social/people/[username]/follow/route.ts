import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

type Ctx = { params: Promise<{ username: string }> };

export const POST = handler(async (_req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  limit(`follow:${uid}`, 100, 60);
  return ok(await container().social.follow.follow(uid, (await ctx.params).username));
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  await container().social.follow.unfollow(uid, (await ctx.params).username);
  return ok({ follow: null });
});
