import { z } from "zod";
import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { User } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok, fail } from "@/infrastructure/http/api";

export const GET = handler(async () => {
  const user = await requireUser();
  return ok({
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role ?? "user",
    unit: user.unit,
    heightCm: user.heightCm,
    activeRoutineId: user.activeRoutineId ? String(user.activeRoutineId) : null,
  });
});

const Patch = z.object({
  name: z.string().min(2).max(60).optional(),
  unit: z.enum(["kg", "lb"]).optional(),
  heightCm: z.number().min(80).max(260).nullable().optional(),
  activeRoutineId: z.string().nullable().optional(),
});

export const PATCH = handler(async (req: Request) => {
  const user = await requireUser();
  const parsed = Patch.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();
  await User.updateOne({ _id: user._id }, { $set: parsed.data });
  return ok({ ok: true });
});
