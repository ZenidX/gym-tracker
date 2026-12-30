import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { User } from "@/infrastructure/persistence/mongoose/models";

export const SESSION_COOKIE = "gym_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 días

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("Falta AUTH_SECRET en el entorno");
  return new TextEncoder().encode(s);
}

export type SessionPayload = { uid: string; email: string; name: string };
type OpenSession = SessionPayload & { issuedAt: number };

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
}

export async function readToken(token: string): Promise<OpenSession | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.uid) return null;
    return { uid: String(payload.uid), email: String(payload.email), name: String(payload.name), issuedAt: (payload.iat ?? 0) * 1000 };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** Sesión desde la cookie, sin tocar la base de datos. */
export async function getSession(): Promise<OpenSession | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return readToken(token);
}

export type AppUser = {
  _id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  unit: "kg" | "lb";
  heightCm: number | null;
  birthDate: Date | null;
  activeRoutineId: string | null;
};

/** El usuario de una sesión, si la cuenta existe y la sesión sigue valiendo. */
async function userOf(session: OpenSession): Promise<AppUser | null> {
  await dbConnect();
  const user = await User.findById(session.uid).select("-passwordHash -resetDigest -resetExpiresAt").lean();
  if (!user || (user.sessionsValidFrom && session.issuedAt < user.sessionsValidFrom.getTime())) return null;
  return user as unknown as AppUser;
}

/** Usuario completo. Lanza si no hay sesión (usar en rutas ya protegidas). */
export async function requireUser() {
  const session = await getSession();
  const user = session && (await userOf(session));
  if (!user) throw new UnauthorizedError();
  return user;
}

/** Como requireUser, pero además exige rol admin. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new ForbiddenError();
  return user;
}

/**
 * Igual que requireUser pero para páginas: en vez de lanzar, saca al usuario por
 * /api/auth/logout (que borra la cookie y lleva a /login). Cubre el caso de una
 * cookie válida cuya cuenta ya no existe.
 */
export async function requireUserPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await userOf(session);
  if (!user) redirect("/api/auth/logout");

  return user;
}

/** Página solo para admins: el resto se va al dashboard. */
export async function requireAdminPage() {
  const user = await requireUserPage();
  if (user.role !== "admin") redirect("/");
  return user;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("No autenticado");
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor() {
    super("Sin permisos");
    this.name = "ForbiddenError";
  }
}
