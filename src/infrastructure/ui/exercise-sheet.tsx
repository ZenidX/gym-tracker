"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { api } from "@/infrastructure/http/client";
import { formatDate } from "@/infrastructure/ui/format";

type Ficha = {
  id: string;
  name: string;
  muscleGroup: string;
  secondaryGroups: string[];
  equipment: string;
  category: string | null;
  level: string | null;
  mechanic: string | null;
  images: string[];
  cues: string[];
  instructions: string[];
  history: { date: string; sets: number; volume: number; top: string; e1rm: number }[];
};

/**
 * Ficha del ejercicio SOBRE la sesión, sin navegar: entrar en /ejercicios/[id]
 * durante un entrenamiento dejaba al usuario sin forma de volver a la sesión.
 */
export function ExerciseSheet({ exerciseId, onClose }: { exerciseId: string | null; onClose: () => void }) {
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!exerciseId) return;
    setFicha(null);
    setError(null);
    api<Ficha>(`/api/exercises/${exerciseId}`)
      .then(setFicha)
      .catch((e) => setError(e instanceof Error ? e.message : "Error"));
  }, [exerciseId]);

  // El cierre SIEMPRE va por el historial: así el botón atrás del móvil cierra
  // la ficha en vez de sacarte del entrenamiento, y la X hace exactamente lo
  // mismo. onClose vive en una ref porque llega como función nueva en cada
  // render: como dependencia del efecto remontaría el listener sin parar.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!exerciseId) return;

    window.history.pushState({ ficha: exerciseId }, "");

    const onPop = () => onCloseRef.current();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") window.history.back();
    };

    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
    };
  }, [exerciseId]);

  const cerrar = () => window.history.back();

  if (!exerciseId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={cerrar}>
      <div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl border border-ink-700 bg-ink-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-ink-800 p-4">
          <h3 className="min-w-0 truncate font-semibold">{ficha?.name ?? "Ficha del ejercicio"}</h3>
          <button onClick={cerrar} className="shrink-0 text-sm text-ink-400 hover:text-ink-100">
            Cerrar
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          {!ficha && !error && <p className="text-sm text-ink-400">Cargando…</p>}

          {ficha && (
            <>
              <div className="flex flex-wrap gap-1.5">
                <span className="chip capitalize">{ficha.muscleGroup}</span>
                <span className="chip capitalize">{ficha.equipment}</span>
                {ficha.mechanic && <span className="chip capitalize">{ficha.mechanic}</span>}
                {ficha.level && <span className="chip capitalize">{ficha.level}</span>}
                {ficha.secondaryGroups.map((g) => (
                  <span key={g} className="chip capitalize opacity-70">
                    {g}
                  </span>
                ))}
              </div>

              {ficha.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {ficha.images.map((src, i) => (
                    <div key={src} className="relative aspect-square overflow-hidden rounded-xl bg-ink-800">
                      <Image
                        src={src}
                        alt={`${ficha.name} — ${i === 0 ? "inicio" : "final"}`}
                        fill
                        sizes="(max-width: 640px) 45vw, 220px"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              {ficha.cues.length > 0 && (
                <div>
                  <div className="label">Puntos clave</div>
                  <ul className="space-y-1.5">
                    {ficha.cues.map((c) => (
                      <li key={c} className="flex gap-2 text-sm text-ink-300">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-accent" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {ficha.history.length > 0 && (
                <div>
                  <div className="label">Últimas veces</div>
                  <ul className="space-y-1.5">
                    {ficha.history.map((h) => (
                      <li key={h.date} className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-ink-400">{formatDate(h.date)}</span>
                        <span>
                          <span className="font-medium">{h.top}</span>
                          <span className="text-ink-400"> · {h.sets} series · 1RM {h.e1rm}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {ficha.instructions.length > 0 && (
                <details className="rounded-xl border border-ink-800 bg-ink-850 p-3">
                  <summary className="cursor-pointer text-sm text-ink-300">Ejecución paso a paso (en inglés)</summary>
                  <ol className="mt-2 space-y-1.5">
                    {ficha.instructions.map((step, i) => (
                      <li key={i} className="flex gap-2 text-sm text-ink-300">
                        <span className="shrink-0 text-ink-400">{i + 1}.</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
