import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { clientIp, limit } from "@/infrastructure/http/rate-limit";

export const POST = handler(async (req: Request) => {
  limit(`reset:${clientIp(req)}`, 10, 15);
  const body = await req.json();
  await container().identity.resetPassword.execute({ token: String(body.token ?? ""), next: String(body.password ?? "") });
  return ok({ ok: true });
});
