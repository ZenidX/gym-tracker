"use client";

import { useEffect, useState } from "react";
import { api } from "@/infrastructure/http/client";
import { compactKg, formatDate } from "@/infrastructure/ui/format";
import { IconTrash } from "./icons";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
  workouts: number;
  lastWorkout: string | null;
  volume: number;
  routines: number;
  bodyLogs: number;
  customExercises: number;
};

export function AdminUsers({ selfId }: { selfId: string }) {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);

  async function load() {
    setUsers(await api<AdminUser[]>("/api/admin/users"));
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  async function toggleRole(u: AdminUser) {
    const next = u.role === "admin" ? "user" : "admin";
    if (u.id === selfId && next === "user" && !confirm("Vas a quitarte a ti mismo el rol de admin. ¿Seguir?")) return;
    setBusy(u.id);
    setError(null);
    try {
      await api(`/api/admin/users/${u.id}`, { method: "PATCH", json: { role: next } });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(null);
    }
  }

  async function remove(u: AdminUser) {
    if (!confirm(`¿Borrar la cuenta de ${u.name} (${u.email}) y todos sus datos? No se puede deshacer.`)) return;
    setBusy(u.id);
    setError(null);
    try {
      await api(`/api/admin/users/${u.id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(null);
    }
  }

  async function resetLink(u: AdminUser) {
    setBusy(u.id);
    setError(null);
    try {
      const { token } = await api<{ token: string }>(`/api/admin/users/${u.id}/reset`, { method: "POST" });
      setLink({ id: u.id, url: `${location.origin}/recuperar#${token}` });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(null);
    }
  }

  if (error) return <p className="card text-sm text-red-300">{error}</p>;
  if (!users) return <p className="text-sm text-ink-400">Cargando…</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Usuarios" value={String(users.length)} />
        <Stat label="Admins" value={String(users.filter((u) => u.role === "admin").length)} />
        <Stat label="Entrenos" value={String(users.reduce((a, u) => a + u.workouts, 0))} />
      </div>

      <ul className="space-y-3">
        {users.map((u) => (
          <li key={u.id} className="card space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-semibold">{u.name}</span>
                  {u.role === "admin" && (
                    <span className="chip border-lime-accent/40 bg-lime-accent/10 text-lime-accent">admin</span>
                  )}
                  {u.id === selfId && <span className="chip">tú</span>}
                </div>
                <div className="truncate text-xs text-ink-400">{u.email}</div>
                <div className="mt-1 text-xs text-ink-400">
                  Alta {formatDate(u.createdAt)}
                  {u.lastWorkout && ` · último entreno ${formatDate(u.lastWorkout)}`}
                </div>
              </div>
              <button
                onClick={() => remove(u)}
                disabled={busy === u.id || u.id === selfId}
                className="shrink-0 rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-red-300 disabled:opacity-30"
                aria-label="Borrar cuenta"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="chip">{u.workouts} entrenos</span>
              <span className="chip">{compactKg(u.volume)} kg totales</span>
              <span className="chip">{u.routines} rutinas</span>
              <span className="chip">{u.bodyLogs} registros de cuerpo</span>
              {u.customExercises > 0 && <span className="chip">{u.customExercises} ejercicios propios</span>}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => toggleRole(u)} disabled={busy === u.id} className="btn-ghost py-2 text-xs">
                {u.role === "admin" ? "Quitar admin" : "Hacer admin"}
              </button>
              <button onClick={() => resetLink(u)} disabled={busy === u.id} className="btn-ghost py-2 text-xs">
                Enlace de contraseña
              </button>
            </div>
            {link?.id === u.id && (
              <div className="space-y-1 text-xs text-ink-300">
                <p>Pásaselo solo a {u.name}, tras comprobar que es quien dice ser. Vale 24 horas y un solo uso.</p>
                <input readOnly value={link.url} onFocus={(e) => e.target.select()} className="input text-xs" aria-label="Enlace para cambiar la contraseña" />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}
