import { requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";

/** Inicio, o los entrenos de una persona con ?de=usuario. */
export const GET = handler(async (req: Request) => {
  const uid = String((await requireUser())._id);
  const q = new URL(req.url).searchParams;
  const person = q.get("de");
  const { feed } = container().social;
  return ok(person ? await feed.ofPerson(uid, person, q.get("before")) : await feed.home(uid, q.get("before")));
});
