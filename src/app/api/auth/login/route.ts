import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { User } from "@/lib/models";
import { verifyPassword, signSession, setSessionCookie } from "@/lib/auth";
import { ensureCatalog } from "@/lib/catalog-seed";
import { handler, ok, fail } from "@/lib/api";

const Body = z.object({
  email: z.string().email("Email no válido"),
  password: z.string().min(1, "Falta la contraseña"),
});

export const POST = handler(async (req: Request) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();
  await ensureCatalog();

  const user = await User.findOne({ email: parsed.data.email.toLowerCase() });
  if (!user) return fail("Email o contraseña incorrectos", 401);

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) return fail("Email o contraseña incorrectos", 401);

  const token = await signSession({ uid: String(user._id), email: user.email, name: user.name });
  await setSessionCookie(token);

  return ok({ id: String(user._id), name: user.name, email: user.email });
});
