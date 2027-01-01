"use client";

import { useEffect, useState } from "react";
import { disablePush, enablePush, pushState, syncPush, testPush, type PushState } from "./push";

const PROMPT_KEY = "gym:push-prompt";
const INSTALL = "En iPhone, primero añade la app a la pantalla de inicio: botón Compartir, «Añadir a pantalla de inicio», y ábrela desde ahí.";

function usePush() {
  const [state, setState] = useState<PushState | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    pushState().then(setState, () => setState("unsupported"));
  }, []);

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setMsg("");
    try {
      setMsg(await action());
    } catch {
      setMsg("No ha funcionado. Prueba otra vez.");
    } finally {
      setBusy(false);
    }
  }

  const enable = () =>
    run(async () => {
      const now = await enablePush();
      setState(now);
      return now === "on" ? "Activados en este dispositivo." : "Hace falta tu permiso para avisarte.";
    });

  return { state, setState, msg, busy, run, enable };
}

/** En segundo plano, en todas las páginas. */
export function PushSync() {
  useEffect(() => {
    syncPush().catch(() => {});
  }, []);
  return null;
}

/** En Ajustes: los avisos de este dispositivo. */
export function PushSettings() {
  const { state, setState, msg, busy, run, enable } = usePush();

  return (
    <div className="card space-y-3">
      <div>
        <h2 className="font-semibold">Avisos en este dispositivo</h2>
        <p className="text-sm text-ink-400">
          {state === "install"
            ? INSTALL
            : state === "unsupported"
              ? "Este navegador no permite avisos."
              : state === "blocked"
                ? "Están bloqueados. Permite las notificaciones de gym.zenidx.com en los ajustes del navegador."
                : "El fin del descanso con el móvil bloqueado, y cuando alguien te sigue, comenta o le gusta un entreno tuyo."}
        </p>
      </div>
      {state === "off" && (
        <button onClick={enable} disabled={busy} className="btn-primary w-full">
          Activar avisos
        </button>
      )}
      {state === "on" && (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => run(async () => ((await testPush()) ? "Enviado. Debería llegarte ya." : "No se ha podido enviar."))}
            disabled={busy}
            className="btn-ghost"
          >
            Probar
          </button>
          <button
            onClick={() =>
              run(async () => {
                await disablePush();
                setState("off");
                return "Desactivados en este dispositivo.";
              })
            }
            disabled={busy}
            className="btn-ghost"
          >
            Desactivar
          </button>
        </div>
      )}
      <p role="status" className="text-sm text-ink-300 empty:hidden">
        {msg}
      </p>
    </div>
  );
}

/** Durante el entreno, una vez: se ofrece cuando hace falta. */
export function PushPrompt() {
  const { state, msg, busy, enable } = usePush();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(PROMPT_KEY) === "1");
    } catch {
      // sin almacenamiento no se podría cerrar para siempre: mejor no salir
    }
  }, []);

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(PROMPT_KEY, "1");
    } catch {
      // ídem
    }
  }

  if (dismissed || (state !== "off" && state !== "install")) return null;

  return (
    <div className="card space-y-3">
      <p className="text-sm text-ink-300">
        ¿Te aviso cuando acabe el descanso, aunque el móvil esté bloqueado?
        {state === "install" && ` ${INSTALL}`}
      </p>
      <div className="flex gap-2">
        {state === "off" && (
          <button onClick={enable} disabled={busy} className="btn-primary flex-1">
            Avísame
          </button>
        )}
        <button onClick={dismiss} className="btn-ghost flex-1">
          {state === "install" ? "Entendido" : "No, gracias"}
        </button>
      </div>
      <p role="status" className="text-sm text-ink-300 empty:hidden">
        {msg}
      </p>
    </div>
  );
}
