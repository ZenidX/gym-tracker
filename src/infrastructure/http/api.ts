import { NextResponse } from "next/server";
import { ApplicationError } from "@/application/errors";
import { ForbiddenError, UnauthorizedError } from "@/infrastructure/auth/auth";

export function ok<T>(data: T, init?: number) {
  return NextResponse.json(data, { status: init ?? 200 });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

const MAX_BODY = 5 * 1024 * 1024;

/**
 * Envuelve un handler y traduce errores a respuestas JSON. Los errores de
 * aplicación traen su propio código, así que el borde HTTP no necesita saber
 * nada del caso de uso que falló.
 */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      const [req] = args;
      if (req instanceof Request && Number(req.headers.get("content-length") ?? 0) > MAX_BODY) {
        return fail("Demasiados datos de una vez", 413);
      }
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApplicationError) return fail(err.message, err.status);
      if (err instanceof UnauthorizedError) return fail("No autenticado", 401);
      if (err instanceof ForbiddenError) return fail(err.message, 403);
      if (err instanceof SyntaxError) return fail("Petición mal formada", 400);

      // El detalle va al registro: fuera podría enseñar cosas internas.
      console.error("[api]", err);
      return fail("Algo ha fallado. Inténtalo otra vez.", 500);
    }
  };
}
