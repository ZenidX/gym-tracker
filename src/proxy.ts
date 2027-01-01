import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const PUBLIC_PATHS = ["/login", "/registro"];
/** Se ven igual con sesión o sin ella. */
const OPEN_PATHS = ["/privacidad", "/recuperar"];
const SESSION_COOKIE = "gym_session";

async function isValid(token: string | undefined) {
  if (!token || !process.env.AUTH_SECRET) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));
    return true;
  } catch {
    return false;
  }
}

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (OPEN_PATHS.includes(pathname)) return NextResponse.next();
  const authed = await isValid(req.cookies.get(SESSION_COOKIE)?.value);

  if (PUBLIC_PATHS.includes(pathname)) {
    if (authed) return NextResponse.redirect(new URL("/", req.url));
    return NextResponse.next();
  }

  if (!authed) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Todo salvo estáticos y las rutas de autenticación (login/registro/logout).
    // `media` queda fuera a propósito: son las fotos del catálogo público de
    // ejercicios y el optimizador de imágenes las pide sin cookie de sesión.
    "/((?!_next/static|_next/image|media/|favicon.ico|manifest.webmanifest|icon.svg|icon-|apple-icon.png|badge.png|sw.js|api/auth/login|api/auth/register|api/auth/logout|api/auth/reset).*)",
  ],
};
