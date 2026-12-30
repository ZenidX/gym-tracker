import { z } from "zod";
import { requireAdmin } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { User } from "@/infrastructure/persistence/mongoose/models";
import { container } from "@/infrastructure/container";
import { handler, ok, fail } from "@/infrastructure/http/api";

type Ctx = { params: Promise<{ id: string }> };

const Patch = z.object({ role: z.enum(["user", "admin"]) });

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const parsed = Patch.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();

  // No dejar el sistema sin ningún admin.
  if (parsed.data.role === "user") {
    const admins = await User.countDocuments({ role: "admin" });
    const target = await User.findById(id).lean();
    if (!target) return fail("Usuario no encontrado", 404);
    if (target.role === "admin" && admins <= 1) return fail("Debe quedar al menos un admin", 409);
  }

  await User.updateOne({ _id: id }, { $set: { role: parsed.data.role } });
  return ok({ ok: true, self: String(admin._id) === id });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;

  if (String(admin._id) === id) return fail("No puedes borrar tu propia cuenta desde aquí", 409);

  if (!(await container().repos.accountRepo.deleteWithData(id))) return fail("Usuario no encontrado", 404);
  return ok({ ok: true });
});
