import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { User } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok } from "@/infrastructure/http/api";
import { container } from "@/infrastructure/container";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;

  return ok(
    await container().training.getRoutine.execute({
      user_id: String(user._id),
      routine_id: id,
      active_routine_id: user.activeRoutineId ? String(user.activeRoutineId) : null,
    }),
  );
});

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const { active, ...fields } = await req.json();

  if (Object.keys(fields).length > 0) {
    await container().training.updateRoutine.execute({
      ...fields,
      user_id: String(user._id),
      routine_id: id,
    });
  }

  // Cuál es la rutina activa es un dato del usuario (BC identity), no de la
  // rutina: se queda fuera del caso de uso de training.
  if (active !== undefined) {
    await dbConnect();
    await User.updateOne({ _id: user._id }, { $set: { activeRoutineId: active ? id : null } });
  }

  return ok({ ok: true });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;

  const res = await container().training.deleteRoutine.execute({
    user_id: String(user._id),
    routine_id: id,
  });

  await dbConnect();
  await User.updateOne({ _id: user._id, activeRoutineId: id }, { $set: { activeRoutineId: null } });
  return ok(res);
});
