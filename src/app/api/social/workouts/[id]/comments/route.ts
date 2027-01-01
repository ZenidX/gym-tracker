import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const uid = String((await requireUser())._id);
  limit(`comment:${uid}`, 30, 10);
  await container().social.react.comment(uid, (await ctx.params).id, (await req.json()).text);
  return ok({ ok: true }, 201);
});
