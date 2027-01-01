import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

export const POST = handler(async (req: Request) => {
  const uid = String((await requireUser())._id);
  limit(`push-test:${uid}`, 10, 10);
  const result = await container().notifications.devices.test(uid, String((await req.json()).endpoint ?? ""));
  return ok({ result });
});
