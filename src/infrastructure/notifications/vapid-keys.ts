import { generateVAPIDKeys } from "web-push";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { PushKeys } from "@/infrastructure/persistence/mongoose/notification-models";
import type { VapidKeys } from "./web-push-sender";

let cached: VapidKeys | null = null;

/** Se crean solas la primera vez. Si cambiaran, habría que volver a activar cada móvil. */
export async function vapidKeys(): Promise<VapidKeys> {
  if (cached) return cached;
  await dbConnect();
  const read = () => PushKeys.findById("vapid").lean<VapidKeys | null>();
  let keys = await read();
  if (!keys) {
    // Si dos peticiones las crean a la vez, gana la primera y se lee esa.
    await PushKeys.updateOne({ _id: "vapid" }, { $setOnInsert: generateVAPIDKeys() }, { upsert: true }).catch(() => {});
    keys = await read();
  }
  if (!keys) throw new Error("No se han podido crear las claves de los avisos");
  return (cached = { publicKey: keys.publicKey, privateKey: keys.privateKey });
}
