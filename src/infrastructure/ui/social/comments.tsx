"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CommentDto } from "@/application/use_cases/social/shared-workouts";
import { api } from "@/infrastructure/http/client";
import { formatDateTime } from "@/infrastructure/ui/format";

export function Comments({ workoutId, comments }: { workoutId: string; comments: CommentDto[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo ha fallado");
    } finally {
      setBusy(false);
    }
  }

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await api(`/api/social/workouts/${workoutId}/comments`, { method: "POST", json: { text } });
      setText("");
    });
  };

  return (
    <section id="comentarios" className="card scroll-mt-20 space-y-4">
      <h2 className="font-semibold">Comentarios</h2>
      {comments.length === 0 && <p className="text-sm text-ink-400">Todavía no hay ninguno.</p>}
      <ul className="space-y-3">
        {comments.map((c) => (
          <li key={c.id} className="text-sm">
            <div className="flex items-baseline gap-2">
              <Link href={`/perfil/${c.author.username}`} className="font-semibold hover:underline">{c.author.name}</Link>
              <span className="text-xs text-ink-400">{formatDateTime(c.at)}</span>
              {c.canDelete && (
                <button
                  disabled={busy} className="ml-auto p-1 text-xs text-ink-400 hover:text-red-300"
                  onClick={() => confirm("¿Borrar este comentario?") && run(() => api(`/api/social/comments/${c.id}`, { method: "DELETE" }))}
                >
                  Borrar
                </button>
              )}
            </div>
            <p className="whitespace-pre-wrap break-words text-ink-300">{c.text}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={send} className="flex gap-2">
        <input
          aria-label="Escribe un comentario" placeholder="Escribe un comentario" required maxLength={500}
          className="input" value={text} onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" disabled={busy || !text.trim()} className="btn-primary shrink-0">Enviar</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </section>
  );
}
