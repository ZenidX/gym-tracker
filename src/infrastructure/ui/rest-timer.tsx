"use client";

import { useEffect, useRef, useState } from "react";
import { cx, formatClock } from "@/infrastructure/ui/format";

type Props = {
  /** Hora de fin, en ms: vive en la sesión para no reiniciarse al cambiar de vista. */
  endsAt: number;
  /** Lo que viene después del descanso. */
  next?: string | null;
  /** En el móvil, flota sobre la lista; en pantalla ancha siempre va en su columna. */
  floating?: boolean;
  onExtend: () => void;
  onDone: () => void;
};

/**
 * Cuenta atrás de descanso. Suena y vibra al terminar. Se calcula contra la hora
 * de fin, no contando segundos: si el móvil frena la página, no se alarga.
 */
export function RestTimer({ endsAt, next, floating = false, onExtend, onDone }: Props) {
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
    // Al desbloquear el móvil bastante después, pitar ya no dice nada.
    if (Date.now() - endsAt < 5_000) {
      beep();
      navigator.vibrate?.([200, 80, 200]);
    }
    onDoneRef.current();
  }, [left, endsAt]);

  return (
    <div
      className={cx(
        "text-center",
        floating
          ? "fixed inset-x-3 bottom-[76px] z-40 mx-auto grid max-w-lg grid-cols-[1fr_auto] items-center gap-x-4 rounded-2xl border border-lime-accent/40 bg-ink-850 px-4 py-3 shadow-lg md:bottom-6 lg:static lg:block lg:max-w-none lg:space-y-6 lg:border-0 lg:bg-transparent lg:px-0 lg:py-6 lg:shadow-none"
          : "space-y-6 py-6",
      )}
    >
      <div className="min-w-0">
        <p className={cx("text-lg text-ink-300", floating && "hidden lg:block")}>Descansa</p>
        <div
          role="timer"
          className={cx("font-black tabular-nums text-lime-accent", floating ? "text-6xl lg:mt-6 lg:text-8xl" : "mt-6 text-8xl")}
        >
          {formatClock(left)}
        </div>
        {next && (
          <p className={cx("text-ink-300", floating ? "truncate text-xs lg:mt-6 lg:text-base" : "mt-6")}>
            Después: <span className="font-semibold text-ink-100">{next}</span>
          </p>
        )}
      </div>
      <div className={cx("grid", floating ? "gap-2 lg:gap-3" : "gap-3")}>
        <button onClick={onDone} className={cx("btn-primary w-full", floating ? "py-3 lg:py-5 lg:text-lg" : "py-5 text-lg")}>
          Seguir ya
        </button>
        <button onClick={onExtend} className={cx("btn-ghost w-full", floating ? "py-2 lg:py-3" : "py-3")}>
          +30 segundos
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
