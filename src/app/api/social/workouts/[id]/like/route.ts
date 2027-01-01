import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ id: string }> };

const set = (liked: boolean) =>
  handler(async (_req: Request, ctx: Ctx) => {
    const uid = String((await requireUser())._id);
    await container().social.react.like(uid, (await ctx.params).id, liked);
    return ok({ liked });
  });

export const POST = set(true);
export const DELETE = set(false);
