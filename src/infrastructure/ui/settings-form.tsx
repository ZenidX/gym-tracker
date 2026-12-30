"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { IconTrash } from "./icons";

export function SettingsForm({
  initial,
  customExercises,
  totalWorkouts,
}: {
  initial: { name: string; email: string; heightCm: number | null };
  customExercises: { id: string; name: string; muscleGroup: string }[];
  totalWorkouts: number;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [heightCm, setHeightCm] = useState(initial.heightCm ? String(initial.heightCm) : "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await api("/api/auth/me", {
        method: "PATCH",
        json: { name, heightCm: heightCm ? Number(heightCm) : null },
      });
      setMsg("Guardado");
      router.refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function removeExercise(id: string) {
    if (!confirm("¿Borrar este ejercicio propio? No afecta a los entrenamientos ya registrados.")) return;
    await api(`/api/exercises/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="card space-y-3">
        <h2 className="font-semibold">Cuenta</h2>

        <div>
          <label className="label" htmlFor="name">
            Nombre
          </label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" className="input opacity-60" value={initial.email} disabled />
        </div>

        <div>
          <label className="label" htmlFor="height">
            Altura (cm)
          </label>
          <input
            id="height"
            type="number"
            inputMode="numeric"
            className="input"
            placeholder="—"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
          />
        </div>

        {msg && <p className="text-sm text-ink-300">{msg}</p>}

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Guardando…" : "Guardar"}
        </button>
      </form>

      <div className="card">
        <h2 className="mb-2 font-semibold">Ejercicios propios</h2>
        {customExercises.length === 0 ? (
          <p className="text-sm text-ink-400">
            No has creado ninguno. Puedes añadirlos desde el buscador al montar una rutina o entrenar.
          </p>
        ) : (
          <ul className="divide-y divide-ink-800">
            {customExercises.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{e.name}</div>
                  <div className="text-xs capitalize text-ink-400">{e.muscleGroup}</div>
                </div>
                <button
                  onClick={() => removeExercise(e.id)}
                  className="shrink-0 rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-red-300"
                  aria-label="Borrar ejercicio"
                >
                  <IconTrash className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h2 className="mb-1 font-semibold">Datos</h2>
        <p className="text-sm text-ink-400">{totalWorkouts} entrenamientos registrados en tu cuenta.</p>
      </div>
    </div>
  );
}
