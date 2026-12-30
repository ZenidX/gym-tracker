import { z } from "zod";
import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { CoachMessage } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok, fail } from "@/infrastructure/http/api";

/**
 * La web NUNCA ejecuta a Claude: encola el mensaje y el worker del host
 * (gym-coach-worker.service) lanza el turno en su contenedor. Mismo patrón que
 * el agente de CoorDUAL.
 *
 * De momento solo para admins: cada turno consume la suscripción de Claude Code
 * del dueño de la instancia, no una API key por usuario.
 */
function coachAllowed(user: { role: "user" | "admin" }) {
  return user.role === "admin";
}

export const GET = handler(async () => {
  const user = await requireUser();
  if (!coachAllowed(user)) return fail("El entrenador está limitado a administradores", 403);

  await dbConnect();
  const mensajes = await CoachMessage.find({ userId: user._id }).sort({ creado_at: 1 }).limit(200).lean();

  return ok(
    mensajes.map((m) => ({
      id: String(m._id),
      texto: m.texto,
      respuesta: m.respuesta,
      estado: m.estado,
      creado_at: m.creado_at,
      respondido_at: m.respondido_at,
    })),
  );
});

const Body = z.object({ texto: z.string().min(2, "Escribe algo más").max(4000) });

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  if (!coachAllowed(user)) return fail("El entrenador está limitado a administradores", 403);

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();

  // Rescate: un turno cuyo contenedor muera (o un reinicio del host) dejaría el
  // mensaje en "corriendo" para siempre y bloquearía la conversación.
  const limite = new Date(Date.now() - 10 * 60 * 1000);
  await CoachMessage.updateMany(
    { userId: user._id, estado: { $in: ["solicitado", "asignado", "corriendo"] }, creado_at: { $lt: limite } },
    { $set: { estado: "error", respuesta: "El turno se quedó colgado y se ha dado por perdido.", respondido_at: new Date() } },
  );

  // Un turno a la vez por usuario: el worker es serial y encolar de más solo
  // provoca respuestas cruzadas.
  const pendiente = await CoachMessage.findOne({
    userId: user._id,
    estado: { $in: ["solicitado", "asignado", "corriendo"] },
  }).lean();
  if (pendiente) return fail("Espera a que responda al mensaje anterior", 409);

  const msg = await CoachMessage.create({
    userId: user._id,
    texto: parsed.data.texto,
    estado: "solicitado",
    creado_at: new Date(),
  });

  return ok({ id: String(msg._id) }, 201);
});
