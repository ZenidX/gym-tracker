import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { BodyLog } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok, fail } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  await dbConnect();
  const res = await BodyLog.deleteOne({ _id: id, userId: user._id });
  if (res.deletedCount === 0) return fail("Registro no encontrado", 404);
  return ok({ ok: true });
});
