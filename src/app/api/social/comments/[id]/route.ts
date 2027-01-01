import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

export const DELETE = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const uid = String((await requireUser())._id);
  await container().social.react.deleteComment(uid, (await ctx.params).id);
  return ok({ ok: true });
});
