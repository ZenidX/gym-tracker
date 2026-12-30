"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";

export function ResetForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // El token va tras la almohadilla: el navegador no lo envía ni queda en registros.
      await api("/api/auth/reset", { method: "POST", json: { token: location.hash.slice(1), password } });
      router.replace("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se ha podido cambiar");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
      <div>
        <label className="label" htmlFor="password">
          Contraseña nueva
        </label>
        <input
          id="password" type="password" autoComplete="new-password" required minLength={8} className="input"
          value={password} onChange={(e) => setPassword(e.target.value)}
        />
        <p className="mt-1.5 text-xs text-ink-400">Mínimo 8 caracteres.</p>
      </div>
      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Guardando…" : "Guardar y entrar"}
      </button>
    </form>
  );
}
