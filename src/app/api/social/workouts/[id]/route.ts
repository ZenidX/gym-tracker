import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  return ok(await container().social.getWorkout.execute(uid, (await ctx.params).id));
});

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  const { hidden } = await req.json();
  await container().social.hideWorkout.execute(uid, (await ctx.params).id, hidden === true);
  return ok({ hidden: hidden === true });
});
