"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { cx, formatClock, formatDuration } from "@/infrastructure/ui/format";
import {
  PACE_HINT,
  STRETCHES,
  WARMUP_DRILLS,
  plannedSeconds,
  stepsFor,
  type Drill,
  type Pace,
  type RunDay,
  type RunStep,
} from "@/domain/value_objects/training/run-plan";
import { BackLink } from "./back-link";

const PACE_STYLE: Record<Pace, string> = {
  suave: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  medio: "border-lime-accent/40 bg-lime-accent/10 text-lime-accent",
  alto: "border-orange-400/50 bg-orange-400/15 text-orange-300",
  descanso: "border-ink-700 bg-ink-850 text-ink-300",
};

const SPOKEN: Record<Pace, string> = {
  suave: "Suave",
  medio: "Ritmo medio",
  alto: "Ritmo alto",
  descanso: "Descansa",
};

/**
 * El reloj se deriva de marcas de tiempo, no de contar ticks: si el móvil
 * frena la página un rato, al volver sigue en el segundo que toca.
 */
type Clock = {
  index: number;
  /** Inicio del paso actual, ya corregido por las pausas. */
  stepStart: number;
  pausedAt: number | null;
  /** Segundos corridos en los pasos ya cerrados. */
  spent: number;
  testSec: number | null;
};

type Phase = "ready" | "running" | "done";

function advance(clock: Clock, steps: RunStep[], now: number): Clock {
  let c = clock;
  while (c.index < steps.length) {
    const seconds = steps[c.index].seconds;
    if (seconds === null || now - c.stepStart < seconds * 1000) return c;
    c = { ...c, index: c.index + 1, stepStart: c.stepStart + seconds * 1000, spent: c.spent + seconds };
  }
  return c;
}

export function RunCoach({ plan }: { plan: RunDay }) {
  const router = useRouter();
  const [withWarmup, setWithWarmup] = useState(true);
  const steps = stepsFor(plan, withWarmup);

  const [phase, setPhase] = useState<Phase>("ready");
  const [clock, setClock] = useState<Clock | null>(null);
  const [now, setNow] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [effort, setEffort] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audio = useRef<AudioContext | null>(null);
  const lastBeep = useRef("");

  const paused = clock?.pausedAt != null;
  const step = clock ? steps[clock.index] : undefined;
  const at = clock?.pausedAt ?? now;
  const inStep = clock ? Math.max(0, (at - clock.stepStart) / 1000) : 0;
  const left = step?.seconds != null ? Math.max(0, Math.ceil(step.seconds - inStep)) : null;

  /* Tic: solo avanza el reloj; lo demás se calcula. */
  useEffect(() => {
    if (phase !== "running" || paused) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setClock((c) => (c ? advance(c, steps, t) : c));
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- steps no cambia con el reloj en marcha
  }, [phase, paused]);

  /* Avisos: cuenta atrás de 3 s y voz al cambiar de paso. */
  const index = clock?.index ?? -1;
  useEffect(() => {
    if (phase !== "running" || index < 0) return;
    if (index >= steps.length) {
      say("Terminado. Buen trabajo.");
      setCompleted(true);
      setPhase("done");
      return;
    }
    tone(audio.current, 990, 0.5);
    navigator.vibrate?.([200, 80, 200]);
    const s = steps[index];
    say(s.isTest ? "Test. Mil metros. Ya." : s.seconds === null ? "Cuarenta metros, de menos a más" : SPOKEN[s.pace]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al cambiar de paso
  }, [index, phase]);

  useEffect(() => {
    if (phase !== "running" || paused || left === null || left < 1 || left > 3) return;
    const key = `${index}-${left}`;
    if (lastBeep.current === key) return;
    lastBeep.current = key;
    tone(audio.current, 660, 0.15);
  }, [left, index, phase, paused]);

  /* Pantalla encendida: con el móvil bloqueado el navegador para los avisos. */
  useEffect(() => {
    if (phase !== "running") return;
    let lock: WakeLockSentinel | null = null;
    let active = true;
    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const l = await navigator.wakeLock?.request("screen");
        if (active) lock = l ?? null;
        else void l?.release();
      } catch {
        // sin permiso o sin soporte: el cronómetro sigue siendo correcto
      }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [phase]);

  useEffect(
    () => () => {
      void audio.current?.close();
      window.speechSynthesis?.cancel();
    },
    [],
  );

  function start() {
    // El audio solo se puede abrir desde un toque del usuario.
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume();
    } catch {
      // sin audio: quedan la vibración y la pantalla
    }
    const t = Date.now();
    setNow(t);
    setClock({ index: 0, stepStart: t, pausedAt: null, spent: 0, testSec: null });
    setPhase("running");
  }

  function togglePause() {
    const t = Date.now();
    setNow(t);
    setClock((c) => {
      if (!c) return c;
      if (c.pausedAt === null) return { ...c, pausedAt: t };
      return { ...c, stepStart: c.stepStart + (t - c.pausedAt), pausedAt: null };
    });
  }

  function nextStep() {
    const t = Date.now();
    setNow(t);
    setClock((c) => {
      if (!c || !steps[c.index]) return c;
      const elapsed = ((c.pausedAt ?? t) - c.stepStart) / 1000;
      return {
        index: c.index + 1,
        stepStart: t,
        pausedAt: null,
        spent: c.spent + elapsed,
        testSec: steps[c.index].isTest ? elapsed : c.testSec,
      };
    });
  }

  function stop() {
    if (!confirm("¿Parar aquí la carrera?")) return;
    setClock((c) => (c ? { ...c, spent: c.spent + inStep } : c));
    setCompleted(false);
    setPhase("done");
  }

  async function save() {
    if (!clock) return;
    setSaving(true);
    setError(null);
    try {
      await api("/api/runs", {
        method: "POST",
        json: {
          day: plan.day,
          durationSec: Math.max(1, Math.round(clock.spent)),
          completed,
          effort,
          testSec: clock.testSec ? Math.max(1, Math.round(clock.testSec)) : null,
          notes,
        },
      });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se ha podido guardar");
      setSaving(false);
    }
  }

  if (phase === "running" && clock && step) {
    const following = steps[clock.index + 1];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-sm text-ink-400">
          <span>
            Día {plan.day} · paso {clock.index + 1} de {steps.length}
          </span>
          <span className="font-mono tabular-nums">{formatClock(clock.spent + inStep)}</span>
        </div>

        <div className={cx("rounded-3xl border px-5 py-10 text-center", PACE_STYLE[step.pace])}>
          <div className="text-xl font-bold">{step.label}</div>
          <div role="timer" className="my-3 font-mono text-8xl font-black tabular-nums text-ink-100">
            {formatClock(left ?? inStep)}
          </div>
          <div className="text-sm">{paused ? "En pausa" : PACE_HINT[step.pace]}</div>
        </div>

        <p className="text-center text-sm text-ink-300">Después: {following ? following.label : "fin"}</p>

        <button onClick={nextStep} className={cx("w-full py-4 text-base", left === null ? "btn-primary" : "btn-ghost")}>
          {step.isTest ? "He llegado a los 1.000 metros" : left === null ? "Tramo hecho" : "Saltar este paso"}
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={togglePause} className="btn-ghost py-4">
            {paused ? "Seguir" : "Pausa"}
          </button>
          <button onClick={stop} className="btn-danger py-4">
            Parar
          </button>
        </div>
      </div>
    );
  }

  if (phase === "done" && clock) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{completed ? "Hecho" : "Lo dejas aquí"}</h1>
          <p className="mt-1 text-sm text-ink-300">
            Día {plan.day} · {formatClock(clock.spent)}
            {clock.testSec !== null && ` · 1.000 m en ${formatClock(clock.testSec)}`}
          </p>
          {!completed && <p className="mt-1 text-sm text-ink-400">Se guarda en el historial y el día sigue pendiente.</p>}
        </div>

        <div className="card">
          <div className="label">¿Cuánto te ha costado?</div>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setEffort(n)}
                aria-pressed={effort === n}
                className={cx("h-11 rounded-lg text-sm font-bold", effort === n ? "bg-lime-accent text-ink-950" : "bg-ink-800")}
              >
                {n}
              </button>
            ))}
          </div>
          <label className="label mt-4" htmlFor="run-notes">
            Notas
          </label>
          <textarea
            id="run-notes"
            rows={2}
            maxLength={1000}
            className="input resize-y"
            placeholder="¿Recuperaste trotando o caminando?"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <DrillList title="Estiramientos · 30 s por lado" drills={STRETCHES} open />

        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        <button onClick={save} disabled={saving} className="btn-primary w-full py-3">
          {saving ? "Guardando…" : "Guardar carrera"}
        </button>
        <button onClick={() => router.push("/")} disabled={saving} className="btn-ghost w-full">
          Salir sin guardar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <BackLink href="/carrera" label="Carrera" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Día {plan.day}</h1>
        <p className="mt-1 text-sm text-ink-300">{plan.summary}</p>
      </div>

      <DrillList
        title="Ejercicios de calentamiento"
        drills={WARMUP_DRILLS}
        hint="Si vuelves de un parón, deja los saltos para más adelante."
      />

      <label className="card flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={withWarmup}
          onChange={(e) => setWithWarmup(e.target.checked)}
          className="h-5 w-5 accent-lime-accent"
        />
        Incluir 8 min de trote suave antes y 5 min después
      </label>

      <button onClick={start} className="btn-primary w-full py-4 text-base">
        Empezar · {formatDuration(plannedSeconds(steps))}
      </button>
      <p className="text-center text-xs text-ink-400">
        Avisa con voz, sonido y vibración. Deja la pantalla encendida: bloqueada, el móvil puede callar los avisos.
      </p>
    </div>
  );
}

function DrillList({ title, drills, hint, open }: { title: string; drills: Drill[]; hint?: string; open?: boolean }) {
  return (
    <details className="card" open={open}>
      <summary className="cursor-pointer text-sm font-semibold">{title}</summary>
      {hint && <p className="mt-2 text-xs text-ink-400">{hint}</p>}
      <ul className="mt-3 space-y-2 text-sm text-ink-300">
        {drills.map((d) => (
          <li key={d.text}>
            {d.text}
            <a href={d.url} target="_blank" rel="noreferrer" className="ml-2 inline-block py-1 font-medium text-lime-accent hover:underline">
              Ver vídeo
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

function tone(ctx: AudioContext | null, frequency: number, seconds: number) {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // el aviso sonoro es un extra
  }
}

function say(text: string) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "es-ES";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    // sin voz: quedan el pitido y la vibración
  }
}
