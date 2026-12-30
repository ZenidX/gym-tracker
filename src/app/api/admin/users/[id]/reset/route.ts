import { requireAdmin } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ id: string }> };

/** Enlace de un solo uso para quien ha olvidado la contraseña. Se le pasa a mano. */
export const POST = handler(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  return ok(await container().identity.issuePasswordReset.execute({ user_id: id }));
});
