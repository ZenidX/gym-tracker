"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";

export function DeleteWorkoutButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm("¿Borrar este entrenamiento del historial?")) return;
    setBusy(true);
    await api(`/api/workouts/${id}`, { method: "DELETE" });
    router.push("/historial");
    router.refresh();
  }

  return (
    <button onClick={remove} disabled={busy} className="btn-danger w-full">
      Borrar entrenamiento
    </button>
  );
}
