import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

/** Activa los avisos en este dispositivo. */
export const POST = handler(async (req: Request) => {
  const uid = String((await requireUser())._id);
  limit(`device:${uid}`, 60, 60);
  await container().notifications.devices.add(uid, await req.json());
  return ok({ ok: true }, 201);
});

export const DELETE = handler(async (req: Request) => {
  const uid = String((await requireUser())._id);
  await container().notifications.devices.remove(uid, String((await req.json()).endpoint ?? ""));
  return ok({ ok: true });
});
