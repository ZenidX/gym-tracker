"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/infrastructure/http/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api("/api/auth/login", { method: "POST", json: { email, password } });
      // Solo rutas de esta web: "//otra.com" también empieza por barra.
      const next = params.get("next") ?? "/";
      router.replace(/^\/(?![\/\\])/.test(next) ? next : "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al entrar");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          Contraseña
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Entrando…" : "Entrar"}
      </button>

      <p className="text-center text-sm text-ink-400">
        ¿Sin cuenta?{" "}
        <Link href="/registro" className="font-medium text-lime-accent hover:underline">
          Crear una
        </Link>
      </p>
      <p className="text-center text-xs text-ink-400">
        ¿Has olvidado la contraseña? Escribe a hola@zenidx.com desde tu email.
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-black tracking-tight">
          GYM<span className="text-lime-accent">.</span>
        </h1>
        <p className="mt-2 text-sm text-ink-400">Entrenamientos, rutinas y progreso</p>
      </div>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
