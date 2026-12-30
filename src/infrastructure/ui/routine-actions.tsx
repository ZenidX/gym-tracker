"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { IconPlus } from "./icons";

export function NewRoutineButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api<{ id: string }>("/api/routines", {
        method: "POST",
        json: { name: name.trim(), days: [{ name: "Día 1", exercises: [] }] },
      });
      router.push(`/rutinas/${res.id}`);
    } catch {
      setLoading(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary px-3 py-2 text-sm">
        <IconPlus className="h-4 w-4" />
        Nuevo
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <form
            onSubmit={create}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-3 rounded-2xl border border-ink-700 bg-ink-900 p-4"
          >
            <h3 className="font-semibold">Nuevo plan</h3>
            <input
              autoFocus
              required
              minLength={2}
              className="input"
              placeholder="Ej. Push / Pull / Legs"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="flex gap-2">
              <button type="submit" disabled={loading} className="btn-primary flex-1">
                {loading ? "Creando…" : "Crear"}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

/** Para quien aún no tiene plan: uno sencillo, ya activado y editable. */
export function StarterPlanButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function start() {
    setBusy(true);
    setError(false);
    try {
      await api("/api/routines/starter", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button onClick={start} disabled={busy} className="btn-primary min-h-11 px-6">
        {busy ? "Preparando…" : "Empezar con uno sencillo"}
      </button>
      {error && <p className="text-sm text-red-300">No se ha podido crear. Inténtalo otra vez.</p>}
    </div>
  );
}

export function RoutineActions({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggleActive() {
    setBusy(true);
    await api(`/api/routines/${id}`, { method: "PATCH", json: { active: !active } });
    router.refresh();
    setBusy(false);
  }

  async function remove() {
    if (!confirm("¿Borrar este plan? Los entrenamientos ya registrados se conservan.")) return;
    setBusy(true);
    await api(`/api/routines/${id}`, { method: "DELETE" });
    router.push("/rutinas");
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      <button onClick={toggleActive} disabled={busy} className="btn-ghost flex-1 py-2 text-xs">
        {active ? "Dejar de usar este plan" : "Usar este plan"}
      </button>
      <button onClick={remove} disabled={busy} className="btn-danger px-3 py-2 text-xs">
        Borrar
      </button>
    </div>
  );
}
