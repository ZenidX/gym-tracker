import { requireUser } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { BodyLog } from "@/lib/models";
import { handler, ok, fail } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await dbConnect();
  const res = await BodyLog.deleteOne({ _id: id, userId: user._id });
  if (res.deletedCount === 0) return fail("Registro no encontrado", 404);
  return ok({ ok: true });
});
