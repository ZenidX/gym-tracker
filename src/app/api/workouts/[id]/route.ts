import { requireUser } from "@/infrastructure/auth/auth";
import { handler, ok } from "@/infrastructure/http/api";
import { container } from "@/infrastructure/container";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return ok(await container().training.getWorkout.execute({ user_id: String(user._id), workout_id: id }));
});

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const body = await req.json();

  return ok(
    await container().training.updateWorkout.execute({
      ...body,
      user_id: String(user._id),
      workout_id: id,
    }),
  );
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return ok(await container().training.deleteWorkout.execute({ user_id: String(user._id), workout_id: id }));
});
