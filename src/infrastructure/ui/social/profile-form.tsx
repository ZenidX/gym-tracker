"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { cx } from "@/infrastructure/ui/format";

type Initial = { username: string; name: string; bio: string; isPrivate: boolean };

const AUDIENCES = [
  { isPrivate: true, label: "Privado", text: "Solo ve tus entrenos la gente a la que aceptes." },
  { isPrivate: false, label: "Público", text: "Los ve cualquiera que tenga cuenta en la app." },
];

/** Crear el perfil o cambiarlo. */
export function ProfileForm({ initial, isNew }: { initial: Initial; isNew: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(action: () => Promise<string>) {
    setBusy(true);
    setError("");
    try {
      router.push(await action());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo ha fallado");
    } finally {
      setBusy(false);
    }
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    void submit(async () => {
      const { username } = await api<{ username: string }>("/api/social/profile", { method: "PUT", json: form });
      return isNew ? "/gente" : `/perfil/${username}`;
    });
  };

  const leave = () => {
    if (!confirm("¿Quitar tu perfil? Se borran tus seguidores, me gusta y comentarios. Tus entrenos se quedan.")) return;
    void submit(async () => {
      await api("/api/social/profile", { method: "DELETE" });
      return "/ajustes";
    });
  };

  return (
    <form onSubmit={save} className="card max-w-xl space-y-4">
      <div>
        <label className="label" htmlFor="username">Tu @</label>
        <div className="relative">
        <span aria-hidden className="absolute inset-y-0 left-3 flex items-center text-sm text-ink-400">@</span>
        <input
          id="username" required minLength={3} maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          className="input pl-8" value={form.username} placeholder="letras, números o _"
          onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })}
        />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="profile-name">Nombre que se ve</label>
        <input
          id="profile-name" required maxLength={60} className="input" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </div>
      <div>
        <label className="label" htmlFor="bio">Sobre ti (opcional)</label>
        <textarea
          id="bio" rows={2} maxLength={160} className="input" value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="label">Quién ve tus entrenos</legend>
        {AUDIENCES.map((a) => (
          <label
            key={a.label}
            className={cx(
              "flex cursor-pointer gap-3 rounded-xl border p-3",
              form.isPrivate === a.isPrivate ? "border-lime-accent/60 bg-lime-accent/5" : "border-ink-700",
            )}
          >
            <input
              type="radio" name="audience" checked={form.isPrivate === a.isPrivate} className="mt-1 accent-lime-accent"
              onChange={() => setForm({ ...form, isPrivate: a.isPrivate })}
            />
            <span>
              <span className="block text-sm font-semibold">{a.label}</span>
              <span className="text-sm text-ink-400">{a.text}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <p className="text-xs text-ink-400">
        Se ven los ejercicios, kilos, repeticiones y duración, también de los entrenos que ya tienes. Nunca tu email, tus
        medidas ni tus notas. Cada entreno se puede ocultar por separado. Tu usuario y tu nombre salen en el buscador.
      </p>

      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{isNew ? "Empezar" : "Guardar"}</button>
      {!isNew && (
        <button type="button" onClick={leave} disabled={busy} className="btn-danger w-full">Quitar mi perfil</button>
      )}
    </form>
  );
}
