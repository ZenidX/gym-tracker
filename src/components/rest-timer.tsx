"use client";

import { useEffect, useRef, useState } from "react";
import { formatClock } from "@/lib/utils";
import { IconTimer } from "./icons";

type Props = {
  seconds: number;
  /** Lo que viene después del descanso. */
  next?: string | null;
  onDone: () => void;
  /** "full": pantalla propia en la sesión guiada. "bar": barra sobre la lista. */
  variant?: "bar" | "full";
};

/**
 * Cuenta atrás de descanso. Suena y vibra al terminar. Se calcula contra la hora
 * de fin, no contando segundos: si el móvil frena la página, no se alarga.
 */
export function RestTimer({ seconds, next, onDone, variant = "bar" }: Props) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  const finished = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    if (left > 0 || finished.current) return;
    finished.current = true;
    beep();
    navigator.vibrate?.([200, 80, 200]);
    onDoneRef.current();
  }, [left]);

  const extend = () => setEndsAt((v) => v + 30_000);

  if (variant === "full") {
    return (
      <div className="space-y-6 py-6 text-center">
        <p className="text-lg text-ink-300">Descansa</p>
        <div role="timer" className="text-8xl font-black tabular-nums text-lime-accent">
          {formatClock(left)}
        </div>
        {next && (
          <p className="text-ink-300">
            Después: <span className="font-semibold text-ink-100">{next}</span>
          </p>
        )}
        <button onClick={onDone} className="btn-primary w-full py-5 text-lg">
          Seguir ya
        </button>
        <button onClick={extend} className="btn-ghost w-full py-3">
          30 segundos más
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-x-0 bottom-[68px] z-40 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-lime-accent/40 bg-ink-850 px-4 py-3 shadow-lg md:bottom-6">
      <div className="flex min-w-0 items-center gap-2">
        <IconTimer className="h-5 w-5 shrink-0 text-lime-accent" />
        <div className="min-w-0 text-sm text-ink-300">
          Descanso
          {next && <div className="truncate text-xs text-ink-100">Siguiente: {next}</div>}
        </div>
      </div>
      <span className="font-mono text-2xl font-bold tabular-nums text-lime-accent">{formatClock(left)}</span>
      <div className="flex gap-1.5">
        <button onClick={extend} className="btn-ghost px-2.5 py-1.5 text-xs">
          +30s
        </button>
        <button onClick={onDone} className="btn-ghost px-2.5 py-1.5 text-xs">
          Saltar
        </button>
      </div>
    </div>
  );
}

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
    setTimeout(() => ctx.close(), 900);
  } catch {
    // sin audio disponible: la vibración ya avisa
  }
}
