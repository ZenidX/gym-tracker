import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

export const GET = handler(async () => {
  const user = await requireUser();
  return ok(await container().social.getOwnProfile.execute(String(user._id)));
});

export const PUT = handler(async (req: Request) => {
  const uid = String((await requireUser())._id);
  limit(`profile:${uid}`, 20, 60);
  return ok(await container().social.saveProfile.execute(uid, await req.json()));
});

/** Sale de la parte social. Los entrenos no se tocan. */
export const DELETE = handler(async () => {
  const user = await requireUser();
  await container().social.leave.execute(String(user._id));
  return ok({ ok: true });
});
