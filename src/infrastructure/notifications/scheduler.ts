import type { SchedulerPort } from "@/application/ports/notifications/notification-ports";

/** Temporizadores del propio proceso: la app corre en un solo contenedor. */
export const scheduler: SchedulerPort = {
  at(when, job) {
    setTimeout(() => void job().catch((err) => console.error("[scheduler]", err)), Math.max(0, when.getTime() - Date.now()));
  },
};
