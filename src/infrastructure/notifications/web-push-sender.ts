import { sendNotification } from "web-push";
import type { PushDevice, PushMessage, PushResult, PushSenderPort } from "@/application/ports/notifications/notification-ports";

export type VapidKeys = { publicKey: string; privateKey: string };

const CONTACT = "mailto:hola@zenidx.com";

/** Avisos por el estándar Web Push. El contenido va cifrado hasta el dispositivo. */
export class WebPushSender implements PushSenderPort {
  constructor(private readonly keys: () => Promise<VapidKeys>) {}

  async publicKey(): Promise<string> {
    return (await this.keys()).publicKey;
  }

  async send(device: PushDevice, { ttlSec, urgent, ...content }: PushMessage): Promise<PushResult> {
    try {
      await sendNotification(
        { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
        JSON.stringify(content),
        { vapidDetails: { subject: CONTACT, ...(await this.keys()) }, TTL: ttlSec, urgency: urgent ? "high" : "normal", timeout: 10_000 },
      );
      return "sent";
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) return "gone";
      // Sin la dirección del dispositivo: quien la tenga puede mandarle avisos.
      console.error("[push] no enviado", status ?? (err as Error).message);
      return "failed";
    }
  }
}
