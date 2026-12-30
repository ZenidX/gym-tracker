import { clearSessionCookie } from "@/infrastructure/auth/auth";
import { handler, ok } from "@/infrastructure/http/api";

export const POST = handler(async () => {
  await clearSessionCookie();
  return ok({ ok: true });
});

/**
 * Salida por navegación: la usan las páginas cuando la cookie es válida pero el
 * usuario ya no existe (cuenta borrada). Sin esto quedaría un bucle, porque el
 * proxy ve un JWT bien firmado y no deja llegar a /login.
 */
export const GET = handler(async () => {
  await clearSessionCookie();
  // Relativa: tras el proxy, req.url lleva la dirección interna del contenedor.
  return new Response(null, { status: 303, headers: { location: "/login" } });
});
