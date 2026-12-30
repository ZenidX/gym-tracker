"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/infrastructure/http/client";
import { cx, formatDateTime } from "@/infrastructure/ui/format";

type Message = {
  id: string;
  texto: string;
  respuesta: string;
  estado: "solicitado" | "asignado" | "corriendo" | "ok" | "error";
  creado_at: string;
  respondido_at: string | null;
};

const PENDING = ["solicitado", "asignado", "corriendo"];

const SUGERENCIAS = [
  "¿Cómo voy este último mes?",
  "¿Algún grupo muscular que esté descuidando?",
  "Llevo semanas estancado en press banca, ¿qué hago?",
  "Revisa mi rutina y dime qué cambiarías",
];

export function CoachChat() {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const waiting = messages?.some((m) => PENDING.includes(m.estado)) ?? false;

  async function load() {
    setMessages(await api<Message[]>("/api/coach"));
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  // Mientras haya un turno en marcha, sondear: el worker tarda entre segundos y
  // un par de minutos según lo que tenga que mirar.
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(() => {
      load().catch(() => {});
    }, 4000);
    return () => clearInterval(id);
  }, [waiting]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(value?: string) {
    const body = (value ?? texto).trim();
    if (!body) return;
    setSending(true);
    setError(null);
    try {
      await api("/api/coach", { method: "POST", json: { texto: body } });
      setTexto("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al enviar");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      {messages === null ? (
        <p className="text-sm text-ink-400">Cargando…</p>
      ) : messages.length === 0 ? (
        <div className="card space-y-3">
          <p className="text-sm text-ink-300">
            Lee tu historial completo — rutina, adherencia, volumen por grupo muscular, progresión por ejercicio y
            peso — y responde sobre tus números, no en general.
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGERENCIAS.map((s) => (
              <button key={s} onClick={() => send(s)} disabled={sending} className="chip hover:border-ink-600">
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ul className="space-y-4">
          {messages.map((m) => (
            <li key={m.id} className="space-y-2">
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-lime-accent/10 px-4 py-2.5 text-sm text-ink-100">
                  {m.texto}
                  <div className="mt-1 text-[10px] text-ink-400">{formatDateTime(m.creado_at)}</div>
                </div>
              </div>

              {PENDING.includes(m.estado) ? (
                <div className="flex items-center gap-2 text-sm text-ink-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-lime-accent" />
                  {m.estado === "corriendo" ? "Mirando tu historial…" : "En cola…"}
                </div>
              ) : (
                <div
                  className={cx(
                    "max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-md border px-4 py-3 text-sm",
                    m.estado === "error"
                      ? "border-red-500/30 bg-red-500/10 text-red-200"
                      : "border-ink-700 bg-ink-850 text-ink-100",
                  )}
                >
                  {m.respuesta || "(sin respuesta)"}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div ref={bottom} />

      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="sticky bottom-24 z-20 flex gap-2 md:bottom-6"
      >
        <input
          className="input"
          placeholder={waiting ? "Esperando respuesta…" : "Pregunta lo que quieras sobre tu entrenamiento"}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          disabled={waiting || sending}
        />
        <button type="submit" disabled={waiting || sending || !texto.trim()} className="btn-primary shrink-0">
          Enviar
        </button>
      </form>
    </div>
  );
}
