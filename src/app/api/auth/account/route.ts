import { NextResponse } from "next/server";
import { clearSessionCookie, requireUser } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { handler, ok } from "@/infrastructure/http/api";
import { limit } from "@/infrastructure/http/rate-limit";

/** Descarga de todos los datos propios. */
export const GET = handler(async () => {
  const user = await requireUser();
  const data = await container().repos.accountRepo.exportData(String(user._id));
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="gym-mis-datos.json"',
      "cache-control": "no-store",
    },
  });
});

export const DELETE = handler(async (req: Request) => {
  const user = await requireUser();
  const uid = String(user._id);
  limit(`password:${uid}`, 10, 15);
  const body = await req.json();
  await container().identity.deleteAccount.execute({ user_id: uid, password: String(body.password ?? "") });
  await clearSessionCookie();
  return ok({ ok: true });
});
