import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

export const GET = handler(async (req: Request) => {
  const uid = String((await requireUser())._id);
  limit(`search:${uid}`, 120, 10);
  return ok(await container().social.people.search(uid, new URL(req.url).searchParams.get("q") ?? ""));
});
