import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

export const GET = handler(async (_req: Request, ctx: { params: Promise<{ username: string }> }) => {
  const uid = String((await requireUser())._id);
  const { username } = await ctx.params;
  const { userId: _, ...profile } = await container().social.getProfile.execute(uid, username);
  return ok(profile);
});
