// Avisos en este navegador: activarlos, quitarlos y contar el descanso.

import { api } from "@/infrastructure/http/client";

/**
 * `install`: en iPhone solo hay avisos con la app en la pantalla de inicio.
 * `blocked`: se dijo que no, y solo se cambia en los ajustes del navegador.
 */
export type PushState = "unsupported" | "install" | "blocked" | "off" | "on";

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function needsInstall() {
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return apple && !window.matchMedia("(display-mode: standalone)").matches;
}

async function subscription() {
  if (!supported()) return null;
  return (await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription()) ?? null;
}

const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
const save = (sub: PushSubscription) => api("/api/notifications/devices", { method: "POST", json: sub.toJSON() });

export async function pushState(): Promise<PushState> {
  if (needsInstall()) return "install";
  if (!supported()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && (await subscription()) ? "on" : "off";
}

/** Hay que llamarla desde un toque: el navegador pide permiso. */
export async function enablePush(): Promise<PushState> {
  if ((await Notification.requestPermission()) !== "granted") return pushState();
  await register();
  const registration = await navigator.serviceWorker.ready;
  const { publicKey } = await api<{ publicKey: string }>("/api/notifications/key");
  await save(await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }));
  return "on";
}

export async function disablePush(): Promise<void> {
  const sub = await subscription();
  if (!sub) return;
  await api("/api/notifications/devices", { method: "DELETE", json: { endpoint: sub.endpoint } });
  await sub.unsubscribe();
}

/** Al abrir la app: el navegador puede haber cambiado la dirección de los avisos. */
export async function syncPush(): Promise<void> {
  const sub = await subscription();
  if (!sub) return;
  await register();
  await save(sub);
}

export async function testPush(): Promise<boolean> {
  const sub = await subscription();
  if (!sub) return false;
  const { result } = await api<{ result: string }>("/api/notifications/test", { method: "POST", json: { endpoint: sub.endpoint } });
  return result === "sent";
}

/* El descanso. En fila: cancelar y empezar otro seguidos no pueden llegar al revés. */
let queue: Promise<unknown> = Promise.resolve();

export function remindRest(rest: { workoutId: string; endsAt: number; next: string | null } | null): void {
  queue = queue
    .then(() =>
      rest
        ? api("/api/notifications/rest", {
            method: "PUT",
            keepalive: true,
            json: { workoutId: rest.workoutId, next: rest.next, inMs: Math.max(0, rest.endsAt - Date.now()) },
          })
        : api("/api/notifications/rest", { method: "DELETE", keepalive: true }),
    )
    // Sin red no hay aviso, pero el reloj de la página sigue igual.
    .catch(() => {});
}
