"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";

export function RegisterForm({ requireCode }: { requireCode: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", code: "" });
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api("/api/auth/register", { method: "POST", json: { ...form, accept } });
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al registrarse");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
      <div>
        <label className="label" htmlFor="name">
          Nombre
        </label>
        <input id="name" required className="input" value={form.name} onChange={set("name")} />
      </div>

      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          className="input"
          value={form.email}
          onChange={set("email")}
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="input"
          value={form.password}
          onChange={set("password")}
        />
        <p className="mt-1.5 text-xs text-ink-400">Mínimo 8 caracteres.</p>
      </div>

      {requireCode && (
        <div>
          <label className="label" htmlFor="code">
            Código de invitación
          </label>
          <input id="code" required className="input" value={form.code} onChange={set("code")} />
        </div>
      )}

      <label className="flex items-start gap-3 text-sm text-ink-300">
        <input
          type="checkbox" required checked={accept} onChange={(e) => setAccept(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-lime-accent"
        />
        <span>
          Tengo 14 años o más y acepto la{" "}
          <Link href="/privacidad" target="_blank" className="text-lime-accent hover:underline">
            política de privacidad
          </Link>
          .
        </span>
      </label>

      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Creando…" : "Crear cuenta"}
      </button>

      <p className="text-center text-sm text-ink-400">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-medium text-lime-accent hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
