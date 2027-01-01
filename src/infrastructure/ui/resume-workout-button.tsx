"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";

export function ResumeWorkoutButton({ id, pending }: { id: string; pending: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function resume() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/workouts/${id}/reopen`, { method: "POST" });
      router.push(`/entrenar/${id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se ha podido reabrir");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button onClick={resume} disabled={busy} className="btn-primary w-full">
        {busy ? "Abriendo…" : `Seguir entreno · ${pending === 1 ? "queda 1 serie" : `quedan ${pending} series`}`}
      </button>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
