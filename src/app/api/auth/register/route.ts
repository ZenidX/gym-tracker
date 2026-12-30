import { z } from "zod";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { User } from "@/infrastructure/persistence/mongoose/models";
import { hashPassword, signSession, setSessionCookie } from "@/infrastructure/auth/auth";
import { ensureCatalog } from "@/infrastructure/catalog/catalog-seed";
import { handler, ok, fail } from "@/infrastructure/http/api";

const Body = z.object({
  name: z.string().min(2, "Nombre demasiado corto").max(60),
  email: z.string().email("Email no válido"),
  password: z.string().min(8, "La contraseña necesita al menos 8 caracteres"),
  code: z.string().optional(),
});

export const POST = handler(async (req: Request) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  // La web es pública: si SIGNUP_CODE está definido, el alta exige ese código.
  const expected = process.env.SIGNUP_CODE;
  if (expected && parsed.data.code !== expected) {
    return fail("Código de invitación incorrecto", 403);
  }

  const { name, email, password } = parsed.data;
  await dbConnect();
  await ensureCatalog();

  const exists = await User.findOne({ email: email.toLowerCase() }).lean();
  if (exists) return fail("Ese email ya está registrado", 409);

  // El primer usuario del sistema es admin; el resto entran como usuarios normales.
  const isFirst = (await User.countDocuments()) === 0;

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash: await hashPassword(password),
    role: isFirst ? "admin" : "user",
  });

  const token = await signSession({ uid: String(user._id), email: user.email, name: user.name });
  await setSessionCookie(token);

  return ok({ id: String(user._id), name: user.name, email: user.email });
});
