// Use cases del BC de avisos: en qué dispositivos se avisa y mandar el aviso.

import { z } from "zod";
import { NotFoundError, ValidationError } from "@/application/errors";
import type {
  PushDevice,
  PushDeviceRepositoryPort,
  PushMessage,
  PushResult,
  PushSenderPort,
} from "@/application/ports/notifications/notification-ports";

type Deps = { deviceRepo: PushDeviceRepositoryPort; sender: PushSenderPort };

/** Servicios de avisos de los navegadores. El servidor no llama a ninguna otra dirección. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

function isPushService(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false;
  const url = new URL(endpoint);
  return url.protocol === "https:" && url.port === "" && !url.username && PUSH_HOSTS.some((h) => h.test(url.hostname));
}

const DeviceSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushService),
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{87}=?$/),
    auth: z.string().regex(/^[\w-]{22}(==)?$/),
  }),
});

export class DevicesUseCase {
  constructor(private readonly deps: Deps) {}

  publicKey(): Promise<string> {
    return this.deps.sender.publicKey();
  }

  async add(userId: string, input: unknown): Promise<void> {
    const parsed = DeviceSchema.safeParse(input);
    if (!parsed.success) throw new ValidationError("Este navegador no se puede avisar");
    const { endpoint, keys } = parsed.data;
    await this.deps.deviceRepo.save(userId, { endpoint, ...keys });
  }

  remove(userId: string, endpoint: string): Promise<void> {
    return this.deps.deviceRepo.removeOf(userId, endpoint);
  }

  /** Un aviso de prueba, solo al dispositivo desde el que se pide. */
  async test(userId: string, endpoint: string): Promise<PushResult> {
    const device = (await this.deps.deviceRepo.listOf(userId)).find((d) => d.endpoint === endpoint);
    if (!device) throw new NotFoundError("Este dispositivo no tiene los avisos activados");
    return sendTo(this.deps, device, {
      title: "Avisos activados",
      body: "Así te llegará el fin del descanso.",
      url: "/ajustes",
      tag: "test",
      ttlSec: 60,
      urgent: true,
    });
  }
}

export class NotifyUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(userId: string, message: PushMessage): Promise<void> {
    const devices = await this.deps.deviceRepo.listOf(userId);
    await Promise.all(devices.map((d) => sendTo(this.deps, d, message)));
  }
}

async function sendTo({ deviceRepo, sender }: Deps, device: PushDevice, message: PushMessage): Promise<PushResult> {
  const result = await sender.send(device, message);
  if (result === "gone") await deviceRepo.remove(device.endpoint);
  return result;
}
