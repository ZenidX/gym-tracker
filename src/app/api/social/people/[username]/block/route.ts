import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ username: string }> };

export const POST = handler(async (_req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  await container().social.block.block(uid, (await ctx.params).username);
  return ok({ ok: true });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  await container().social.block.unblock(uid, (await ctx.params).username);
  return ok({ ok: true });
});
