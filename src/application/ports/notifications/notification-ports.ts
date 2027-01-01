// Puertos del BC de avisos: los móviles donde avisar, los descansos en marcha y
// quién lleva el aviso hasta el móvil.

export interface PushDevice {
  /** Dirección que da el navegador; identifica el dispositivo. */
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushMessage {
  title: string;
  body: string;
  /** Página que se abre al tocarlo. */
  url: string;
  /** Un aviso con la misma etiqueta sustituye al anterior. */
  tag: string;
  /** Lo que tarda en dejar de tener sentido, en segundos. */
  ttlSec: number;
  urgent?: boolean;
}

/** `gone`: el navegador ya no quiere avisos y hay que olvidar el dispositivo. */
export type PushResult = "sent" | "gone" | "failed";

export interface PushSenderPort {
  publicKey(): Promise<string>;
  send(device: PushDevice, message: PushMessage): Promise<PushResult>;
}

export interface PushDeviceRepositoryPort {
  /** Un dispositivo es de una sola persona: la última que lo activa. */
  save(userId: string, device: PushDevice): Promise<void>;
  listOf(userId: string): Promise<PushDevice[]>;
  remove(endpoint: string): Promise<void>;
  removeOf(userId: string, endpoint: string): Promise<void>;
}

export interface RestReminder {
  user_id: string;
  workout_id: string;
  next: string;
  fire_at: Date;
}

export interface RestReminderRepositoryPort {
  /** Uno por persona: el nuevo sustituye al que hubiera. */
  save(rest: RestReminder): Promise<void>;
  cancel(userId: string): Promise<void>;
  /** Lo saca de la lista. Null si se cambió o se canceló: así nunca suena dos veces. */
  take(userId: string, fireAt: Date): Promise<RestReminder | null>;
  pending(): Promise<RestReminder[]>;
}

export interface SchedulerPort {
  at(when: Date, job: () => Promise<void>): void;
}

/** Avisar no retrasa ni hace fallar lo que lo provoca. */
export type Notify = (userId: string, message: PushMessage) => void;
