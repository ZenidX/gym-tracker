import { NextResponse } from "next/server";
import { ApplicationError } from "@/application/errors";
import { UnauthorizedError } from "@/infrastructure/auth/auth";

export function ok<T>(data: T, init?: number) {
  return NextResponse.json(data, { status: init ?? 200 });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Envuelve un handler y traduce errores a respuestas JSON. Los errores de
 * aplicación traen su propio código, así que el borde HTTP no necesita saber
 * nada del caso de uso que falló.
 */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApplicationError) return fail(err.message, err.status);
      if (err instanceof UnauthorizedError) return fail("No autenticado", 401);

      const message = err instanceof Error ? err.message : "Error inesperado";
      console.error("[api]", err);
      return fail(message, 500);
    }
  };
}
