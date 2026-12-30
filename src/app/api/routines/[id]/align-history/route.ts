import { requireUser } from "@/infrastructure/auth/auth";
import { handler, ok } from "@/infrastructure/http/api";
import { container } from "@/infrastructure/container";

type Ctx = { params: Promise<{ id: string }> };

/** Pasa el historial importado al formato del plan. `?dryRun=1` solo lo enseña. */
export const POST = handler(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  return ok(
    await container().training.alignHistory.execute({
      user_id: String(user._id),
      routine_id: id,
      dry_run: new URL(req.url).searchParams.get("dryRun") === "1",
    }),
  );
});
