import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

/** Empieza o cambia el descanso: el aviso sale cuando acabe. */
export const PUT = handler(async (req: Request) => {
  const uid = String((await requireUser())._id);
  await container().notifications.rest.start(uid, await req.json());
  return ok({ ok: true });
});

export const DELETE = handler(async () => {
  await container().notifications.rest.cancel(String((await requireUser())._id));
  return ok({ ok: true });
});
