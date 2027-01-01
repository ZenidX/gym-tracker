import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

export const GET = handler(async () => {
  await requireUser();
  return ok({ publicKey: await container().notifications.devices.publicKey() });
});
