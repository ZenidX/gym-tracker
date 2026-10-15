"use client";

import { useEffect, useRef, useState } from "react";
import { formatClock } from "@/lib/utils";
import { IconTimer } from "./icons";

/** Cuenta atrás de descanso. Suena (beep sintetizado) y vibra al terminar. */
export function RestTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [left, setLeft] = useState(seconds);
  const doneRef = useRef(false);

  useEffect(() => {
    setLeft(seconds);
    doneRef.current = false;
  }, [seconds]);

  useEffect(() => {
    const id = setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            beep();
            navigator.vibrate?.([200, 80, 200]);
          }
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (left === 0) {
      const t = setTimeout(onDone, 1500);
      return () => clearTimeout(t);
    }
  }, [left, onDone]);

  return (
    <div className="fixed inset-x-0 bottom-[68px] z-40 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-lime-accent/40 bg-ink-850 px-4 py-3 shadow-lg md:bottom-6">
      <div className="flex items-center gap-2">
        <IconTimer className="h-5 w-5 text-lime-accent" />
        <span className="text-sm text-ink-300">Descanso</span>
      </div>
      <span className="font-mono text-2xl font-bold tabular-nums text-lime-accent">{formatClock(left)}</span>
      <div className="flex gap-1.5">
        <button onClick={() => setLeft((v) => v + 30)} className="btn-ghost px-2.5 py-1.5 text-xs">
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
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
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
