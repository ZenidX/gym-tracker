import { requireUser, setSessionCookie, signSession } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const uid = String(user._id);
  limit(`password:${uid}`, 10, 15);
  const body = await req.json();
  await container().identity.changePassword.execute({ user_id: uid, current: String(body.current ?? ""), next: String(body.next ?? "") });
  // Las demás sesiones se cierran; esta sigue con una nueva.
  await setSessionCookie(await signSession({ uid, email: user.email, name: user.name }));
  return ok({ ok: true });
});
