// Freno de intentos en memoria: hay un solo proceso, y si se reinicia no pasa nada.

import { ApplicationError } from "@/application/errors";

const hits = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 20_000;

export class TooManyRequestsError extends ApplicationError {
  constructor(message = "Demasiados intentos. Espera unos minutos y vuelve a probar.") {
    super(message, 429);
  }
}

/** La web solo se publica por Cloudflare, que pone la IP real en esta cabecera. */
export const clientIp = (req: Request) => req.headers.get("cf-connecting-ip") ?? "desconocida";

export function limit(key: string, max: number, minutes: number, now = Date.now()) {
  if (hits.size > MAX_KEYS) for (const [k, h] of hits) if (h.resetAt <= now) hits.delete(k);
  const hit = hits.get(key);
  if (!hit || hit.resetAt <= now) return void hits.set(key, { count: 1, resetAt: now + minutes * 60_000 });
  if (++hit.count > max) throw new TooManyRequestsError();
}
