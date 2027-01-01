// Use case del BC de avisos: el fin del descanso. Lo cuenta el servidor porque
// con el móvil bloqueado el navegador para el reloj de la página.

import { z } from "zod";
import { ValidationError } from "@/application/errors";
import type {
  PushDeviceRepositoryPort,
  RestReminder,
  RestReminderRepositoryPort,
  SchedulerPort,
} from "@/application/ports/notifications/notification-ports";
import type { NotifyUseCase } from "@/application/use_cases/notifications/devices";

type Deps = {
  restRepo: RestReminderRepositoryPort;
  deviceRepo: PushDeviceRepositoryPort;
  scheduler: SchedulerPort;
  notify: Pick<NotifyUseCase, "execute">;
};

/** Pasado este rato ya no es un aviso, es ruido. */
const TOO_LATE_MS = 60_000;

const RestSchema = z.object({
  workoutId: z.string().regex(/^[0-9a-f]{24}$/),
  /** Lo que falta, no la hora: el reloj del móvil puede ir desviado. */
  inMs: z.number().min(0).max(3_600_000),
  next: z.string().trim().max(120).nullish(),
});

export class RestReminderUseCase {
  constructor(private readonly deps: Deps) {}

  async start(userId: string, input: unknown): Promise<void> {
    const parsed = RestSchema.safeParse(input);
    if (!parsed.success) throw new ValidationError("Descanso no válido");
    if ((await this.deps.deviceRepo.listOf(userId)).length === 0) return;
    const rest: RestReminder = {
      user_id: userId,
      workout_id: parsed.data.workoutId,
      next: parsed.data.next ?? "",
      fire_at: new Date(Date.now() + parsed.data.inMs),
    };
    await this.deps.restRepo.save(rest);
    this.arm(rest);
  }

  cancel(userId: string): Promise<void> {
    return this.deps.restRepo.cancel(userId);
  }

  /** Al arrancar: los descansos que estaban en marcha siguen contando. */
  async resume(): Promise<void> {
    for (const rest of await this.deps.restRepo.pending()) this.arm(rest);
  }

  private arm({ user_id, fire_at }: RestReminder): void {
    this.deps.scheduler.at(fire_at, () => this.fire(user_id, fire_at));
  }

  private async fire(userId: string, fireAt: Date): Promise<void> {
    const rest = await this.deps.restRepo.take(userId, fireAt);
    if (!rest || Date.now() - fireAt.getTime() > TOO_LATE_MS) return;
    await this.deps.notify.execute(userId, {
      title: "Descanso terminado",
      body: rest.next ? `Toca: ${rest.next}` : "A por la siguiente serie.",
      url: `/entrenar/${rest.workout_id}`,
      tag: "rest",
      ttlSec: 60,
      urgent: true,
    });
  }
}
