"use client";

import { useState } from "react";
import { api } from "@/infrastructure/http/client";
import { syncPush } from "./push";

/** Contraseña, copia de los datos y borrado de la cuenta. */
export function AccountSecurity() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ where: "password" | "delete"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(where: "password" | "delete", action: () => Promise<string | null>) {
    setBusy(true);
    setMsg(null);
    try {
      const text = await action();
      if (text) setMsg({ where, text });
    } catch (err) {
      setMsg({ where, text: err instanceof Error ? err.message : "Algo ha fallado" });
    } finally {
      setBusy(false);
    }
  }

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault();
    void run("password", async () => {
      await api("/api/auth/password", { method: "POST", json: { current, next } });
      await syncPush().catch(() => {});
      setCurrent("");
      setNext("");
      return "Contraseña cambiada. Se ha cerrado la sesión en tus otros dispositivos.";
    });
  };

  const removeAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("¿Borrar tu cuenta y todos tus entrenos, planes y medidas? No se puede deshacer.")) return;
    void run("delete", async () => {
      await api("/api/auth/account", { method: "DELETE", json: { password } });
      location.href = "/login";
      return null;
    });
  };

  const field = (id: string, label: string, value: string, set: (v: string) => void, auto: string) => (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id} type="password" autoComplete={auto} required minLength={auto === "new-password" ? 8 : undefined}
        className="input" value={value} onChange={(e) => set(e.target.value)}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <form onSubmit={changePassword} className="card space-y-3">
        <h2 className="font-semibold">Cambiar contraseña</h2>
        {field("current", "Contraseña actual", current, setCurrent, "current-password")}
        {field("next", "Contraseña nueva", next, setNext, "new-password")}
        {msg?.where === "password" && <p className="text-sm text-ink-300">{msg.text}</p>}
        <button type="submit" disabled={busy} className="btn-ghost w-full">
          Cambiar contraseña
        </button>
      </form>

      <div className="card space-y-3">
        <h2 className="font-semibold">Tus datos</h2>
        <a href="/api/auth/account" download className="btn-ghost w-full">
          Descargar todo
        </a>
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm text-red-300">Borrar mi cuenta</summary>
          <form onSubmit={removeAccount} className="mt-2 space-y-3">
            {field("delete-password", "Escribe tu contraseña para confirmar", password, setPassword, "current-password")}
            {msg?.where === "delete" && <p className="text-sm text-red-300">{msg.text}</p>}
            <button type="submit" disabled={busy} className="btn-danger w-full">
              Borrar mi cuenta y mis datos
            </button>
          </form>
        </details>
      </div>
    </div>
  );
}
