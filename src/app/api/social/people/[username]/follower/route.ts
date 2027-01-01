import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ username: string }> };

/** Acepta su solicitud. */
export const POST = handler(async (_req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  await container().social.follow.accept(uid, (await ctx.params).username);
  return ok({ ok: true });
});

/** Rechaza su solicitud o la quita de tus seguidores. */
export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const uid = String((await requireUser())._id);
  await container().social.follow.removeFollower(uid, (await ctx.params).username);
  return ok({ ok: true });
});
