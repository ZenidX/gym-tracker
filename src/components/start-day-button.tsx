"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export function StartDayButton({
  routineId,
  dayId,
  dayIndex,
  disabled,
  label = "Empezar",
}: {
  routineId: string;
  dayId: string;
  /** Posición del día: respaldo cuando el _id del subdocumento falta. */
  dayIndex: number;
  disabled?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ id: string }>("/api/workouts", {
        method: "POST",
        json: { routineId, dayId, dayIndex },
      });
      router.push(`/entrenar/${res.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setLoading(false);
    }
  }

  return (
    <div className="shrink-0 text-right">
      <button onClick={start} disabled={disabled || loading} className="btn-ghost px-3 py-1.5 text-xs">
        {loading ? "…" : label}
      </button>
      {error && <div className="mt-1 text-[11px] text-red-400">{error}</div>}
    </div>
  );
}
