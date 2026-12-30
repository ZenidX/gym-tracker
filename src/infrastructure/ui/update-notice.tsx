"use client";

import { useEffect, useState } from "react";
import { api } from "@/infrastructure/http/client";

const CHECK_MS = 60_000;

/** Un entreno dura horas con la página abierta: avisa si ya hay otra versión. */
export function UpdateNotice({ current }: { current: string }) {
  // La del momento de abrir: al navegar, el servidor ya manda la nueva.
  const [loaded] = useState(current);
  const [found, setFound] = useState(current);
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      api<{ version: string }>("/api/version")
        .then((r) => setFound(r.version))
        .catch(() => {});
    };
    const id = setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (found === loaded || found === dismissed) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 top-3 z-50 mx-auto max-w-lg space-y-3 rounded-2xl border border-lime-accent/40 bg-ink-850 p-4 text-sm shadow-lg"
    >
      <p>
        <span className="font-semibold">Hay una versión nueva.</span> Tus series y el descanso se conservan.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => location.reload()} className="btn-primary">
          Actualizar
        </button>
        <button onClick={() => setDismissed(found)} className="btn-ghost">
          Luego
        </button>
      </div>
    </div>
  );
}
