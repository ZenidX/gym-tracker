import { z } from "zod";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { User } from "@/infrastructure/persistence/mongoose/models";
import { verifyPassword, signSession, setSessionCookie } from "@/infrastructure/auth/auth";
import { ensureCatalog } from "@/infrastructure/catalog/catalog-seed";
import { handler, ok, fail } from "@/infrastructure/http/api";
import { clientIp, limit } from "@/infrastructure/http/rate-limit";

const Body = z.object({
  email: z.string().email("Email no válido"),
  password: z.string().min(1, "Falta la contraseña").max(200),
});

/** Se compara siempre: si no, el tiempo de respuesta diría qué emails existen. */
const NO_ONE = "$2b$12$KqERhcQAmv90Iv7QdQT7We01PKREaT1uzX9XDnLbNWg3zs2D9BPp2";

export const POST = handler(async (req: Request) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  const email = parsed.data.email.toLowerCase();
  const ip = clientIp(req);
  limit(`login:${ip}`, 50, 15);
  limit(`login:${ip}:${email}`, 10, 15);
  limit(`login-email:${email}`, 40, 15);

  await dbConnect();
  await ensureCatalog();

  const user = await User.findOne({ email });

  const valid = await verifyPassword(parsed.data.password, user?.passwordHash ?? NO_ONE);
  if (!user || !valid) return fail("Email o contraseña incorrectos", 401);

  const token = await signSession({ uid: String(user._id), email: user.email, name: user.name });
  await setSessionCookie(token);

  return ok({ id: String(user._id), name: user.name, email: user.email });
});
