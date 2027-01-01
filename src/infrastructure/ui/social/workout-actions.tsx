"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/infrastructure/http/client";

export function CopyWorkoutButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function copy() {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ id: string }>(`/api/social/workouts/${id}/copy`, { method: "POST" });
      router.push(`/rutinas/${r.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se ha podido copiar");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button onClick={copy} disabled={busy} className="btn-ghost w-full">{busy ? "Copiando…" : "Guardar como plan mío"}</button>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </div>
  );
}

export function HideWorkoutToggle({ id, initial }: { id: string; initial: boolean }) {
  const [hidden, setHidden] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function change(next: boolean) {
    setBusy(true);
    setFailed(false);
    try {
      await api(`/api/social/workouts/${id}`, { method: "PATCH", json: { hidden: next } });
      setHidden(next);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="card flex min-h-11 cursor-pointer items-center justify-between gap-3">
      <span>
        <span className="block text-sm font-medium">Solo yo</span>
        <span className="text-sm text-ink-400">
          {failed ? "No se ha guardado. Prueba otra vez." : hidden ? "Nadie más ve este entreno." : "Lo ve quien puede ver tu perfil."}
        </span>
      </span>
      <input
        type="checkbox" checked={hidden} disabled={busy} className="h-5 w-5 accent-lime-accent"
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  );
}
