"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Pace } from "@/domain/value_objects/training/run-plan";
import type { TodayDto, TodayExercise, TodayItem } from "@/application/use_cases/training/get-today";
import { api } from "@/infrastructure/http/client";
import { startOfWeek } from "@/domain/services/shared/week";
import { compactKg, cx, formatDate, formatDuration } from "@/infrastructure/ui/format";
import { LoadOverTimeChart } from "./charts";
import { IconChevron, IconDumbbell } from "./icons";

const HALF_DAY_MS = 12 * 3600 * 1000;
const kg = (n: number) => `${n.toLocaleString("es-ES")} kg`;

export function TodayView({ today }: { today: TodayDto }) {
  const router = useRouter();
  const [selected, setSelected] = useState(Math.max(0, today.next));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo ha fallado. Inténtalo otra vez.");
      setBusy(false);
    }
  }

  function start(item: TodayItem | null) {
    if (item?.kind === "run") return router.push(`/carrera/${item.day}`);
    void run(async () => {
      const json = item ? { routineId: item.routineId, dayId: item.dayId, dayIndex: item.dayIndex } : {};
      const res = await api<{ id: string }>("/api/workouts", { method: "POST", json });
      router.push(`/entrenar/${res.id}`);
    });
  }

  function discard(id: string, doneSets: number) {
    if (doneSets > 0 && !confirm(`¿Descartarlo? Se borrarán las ${doneSets} series hechas.`)) return;
    void run(async () => {
      await api(`/api/workouts/${id}`, { method: "DELETE" });
      router.refresh();
      setBusy(false);
    });
  }

  const { active } = today;
  const item = today.items[selected];

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

        {active && (
          <section className="rounded-2xl border border-lime-accent/40 bg-lime-accent/10 p-4">
            <h2 className="font-semibold">Tienes a medias: {active.title}</h2>
            <p className="mt-1 text-sm text-ink-300">
              {active.totalSets === 0 ? "Está vacío." : `Llevas ${active.doneSets} de ${active.totalSets} series.`}
              <StartedAt iso={active.startedAt} />
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={`/entrenar/${active.id}`} className="btn-primary min-h-11 px-6">
                Seguir
              </Link>
              <button disabled={busy} onClick={() => discard(active.id, active.doneSets)} className="btn-ghost min-h-11">
                Descartar
              </button>
            </div>
          </section>
        )}

        {item ? (
          <section className="space-y-5">
            <div role="group" aria-label="Entrenamientos del plan" className="flex gap-2 overflow-x-auto pb-1">
              {today.items.map((i, n) => (
                <button
                  key={i.name}
                  aria-pressed={n === selected}
                  onClick={() => setSelected(n)}
                  className={cx(
                    "min-h-11 shrink-0 rounded-xl border px-4 py-2 text-left text-sm font-semibold",
                    n === selected ? "border-lime-accent bg-lime-accent/10" : "border-ink-700 bg-ink-850 text-ink-300",
                  )}
                >
                  {i.name}
                  {n === today.next && <span className="ml-2 font-medium text-lime-accent">toca hoy</span>}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-4xl font-black tracking-tight">{item.name}</h1>
                <p className="mt-1 text-ink-300">
                  {item.kind === "run"
                    ? `${item.summary} · unos ${formatDuration(item.seconds)} con calentamiento`
                    : `${item.exercises.length} ejercicios · ${item.exercises.reduce((a, e) => a + e.sets, 0)} series · unos ${formatDuration(item.seconds)}`}
                </p>
              </div>
              <button
                onClick={() => start(item)}
                disabled={busy || Boolean(active)}
                className="btn-primary w-full px-10 py-4 text-lg sm:w-auto"
              >
                {busy ? "Un momento…" : "Empezar"}
              </button>
            </div>
            {active && <p className="text-sm text-ink-400">Para empezar este, sigue o descarta antes el que tienes a medias.</p>}

            {item.kind === "run" ? <RunSteps item={item} /> : <ExerciseList exercises={item.exercises} />}

            {!active && (
              <button onClick={() => start(null)} disabled={busy} className="btn-ghost w-full">
                Entrenar por libre
              </button>
            )}
          </section>
        ) : (
          <section className="card space-y-4 p-6">
            <h1 className="text-3xl font-bold tracking-tight">Elige un plan</h1>
            <p className="text-ink-300">Con un plan verás aquí qué toca cada día, con qué peso y cómo vas mejorando.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/rutinas" className="btn-primary min-h-11 px-6">
                Ver planes
              </Link>
              <button onClick={() => start(null)} disabled={busy || Boolean(active)} className="btn-ghost min-h-11">
                Entrenar por libre
              </button>
            </div>
          </section>
        )}
      </div>

      <aside className="space-y-6">
        <Week dates={today.weekDates} />
        {today.lifts.length > 0 && <Lifts lifts={today.lifts} />}
        <Recent recent={today.recent} />
      </aside>
    </div>
  );
}

function ExerciseList({ exercises }: { exercises: TodayExercise[] }) {
  return (
    <ol className="space-y-2">
      {exercises.map((e, i) => {
        const startsBlock = e.block && exercises[i - 1]?.block !== e.block;
        return (
          <li key={`${e.name}-${i}`}>
            {startsBlock && <h2 className="mb-2 mt-4 text-sm font-bold text-lime-accent">{e.block}, seguidos</h2>}
            <div className="card flex items-center gap-4 p-3">
              <Photo slug={e.slug} />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold leading-snug">{e.name}</h3>
                <p className="mt-0.5 text-sm text-ink-300">
                  {e.sets} × {e.repsMin === e.repsMax ? e.repsMin : `${e.repsMin}-${e.repsMax}`}
                  {e.last && e.last.weight > 0 && (
                    <span className="text-ink-400">
                      {" · "}última vez {kg(e.last.weight)} × {e.last.reps}, {formatDate(e.last.date, { day: "numeric", month: "short" })}
                    </span>
                  )}
                </p>
              </div>
              {e.weight > 0 && <div className="shrink-0 text-right text-xl font-black tabular-nums">{kg(e.weight)}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Los ejercicios propios no tienen foto: un icono mantiene la lista alineada. */
function Photo({ slug }: { slug: string | null }) {
  return (
    <div className="relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ink-800 text-ink-400">
      {!slug && <IconDumbbell className="h-7 w-7" />}
      {slug && <Image src={`/media/ejercicios/${slug}/0.jpg`} alt="" fill sizes="80px" className="object-cover" />}
    </div>
  );
}

const PACE_BAR: Record<Pace, string> = {
  suave: "bg-sky-400/50 h-1/3",
  medio: "bg-lime-accent h-2/3",
  alto: "bg-orange-400 h-full",
  descanso: "bg-ink-600 h-1/6",
};

function RunSteps({ item }: { item: Extract<TodayItem, { kind: "run" }> }) {
  return (
    <div className="space-y-4">
      <div className="card">
        <div aria-hidden className="flex h-24 items-end gap-0.5">
          {item.steps.map((s, i) => (
            <div key={i} style={{ flexGrow: s.seconds ?? 20 }} className={cx("min-w-1 rounded-t", PACE_BAR[s.pace])} />
          ))}
        </div>
        <p className="mt-3 text-xs text-ink-400">Más alto es más rápido; más ancho, más tiempo.</p>
      </div>
      <ol className="card divide-y divide-ink-800 py-1">
        {item.steps.map((s, i) => (
          <li key={i} className="flex justify-between gap-4 py-2.5 text-sm">
            <span>{s.label}</span>
            <span className="tabular-nums text-ink-400">{s.seconds === null ? "a tu ritmo" : minutes(s.seconds)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function minutes(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return [m && `${m} min`, s && `${s} s`].filter(Boolean).join(" ");
}

function Week({ dates }: { dates: string[] }) {
  const trained = new Set(dates.map((d) => new Date(d).toDateString()));
  const now = new Date();
  const monday = startOfWeek(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d;
  });
  return (
    <section className="card">
      <h2 className="font-semibold">Esta semana</h2>
      <ol className="mt-3 grid grid-cols-7 gap-1.5 text-center">
        {days.map((d) => {
          const done = trained.has(d.toDateString());
          const isToday = d.toDateString() === now.toDateString();
          return (
            <li key={d.toDateString()} aria-label={`${formatDate(d, { weekday: "long" })}${done ? ", entrenado" : ""}`}>
              <div className={cx("text-xs", isToday ? "font-bold text-ink-100" : "text-ink-400")}>
                {formatDate(d, { weekday: "narrow" })}
              </div>
              <div
                className={cx(
                  "mt-1 flex aspect-square items-center justify-center rounded-lg text-sm font-semibold tabular-nums",
                  done ? "bg-lime-accent text-ink-950" : "bg-ink-800 text-ink-400",
                  isToday && !done && "ring-2 ring-ink-400",
                )}
              >
                {d.getDate()}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Lifts({ lifts }: { lifts: TodayDto["lifts"] }) {
  const [index, setIndex] = useState(0);
  const lift = lifts[index];
  const last = lift.points[lift.points.length - 1];
  const best = lift.points.reduce((m, p) => (p.weight >= m.weight ? p : m));
  return (
    <section className="card">
      <h2 className="font-semibold">Cómo vas</h2>
      <div role="group" aria-label="Ejercicio" className="mt-3 flex flex-wrap gap-2">
        {lifts.map((l, i) => (
          <button
            key={l.name}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={cx("chip min-h-9", i === index && "border-lime-accent text-ink-100")}
          >
            {l.name}
          </button>
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Figure label="Última vez" weight={last.weight} date={last.date} />
        <Figure label="Tu mejor marca" weight={best.weight} date={best.date} />
      </dl>
      {lift.points.length > 1 && (
        <div className="mt-3">
          <LoadOverTimeChart data={lift.points} />
        </div>
      )}
    </section>
  );
}

function Figure({ label, weight, date }: { label: string; weight: number; date: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-400">{label}</dt>
      <dd className="text-2xl font-black tabular-nums">{kg(weight)}</dd>
      <dd className="text-xs text-ink-400">{formatDate(date)}</dd>
    </div>
  );
}

function Recent({ recent }: { recent: TodayDto["recent"] }) {
  return (
    <section className="card">
      <h2 className="font-semibold">Últimos entrenamientos</h2>
      {recent.length === 0 ? (
        <p className="mt-2 text-sm text-ink-400">Aquí saldrán cuando termines el primero.</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-ink-800">
            {recent.map((w) => (
              <li key={w.id}>
                <Link href={`/historial/${w.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{w.title}</span>
                    <span className="text-xs text-ink-400">
                      {formatDate(w.date, { day: "numeric", month: "short", year: "numeric" })}
                      {w.totalVolume > 0
                        ? ` · ${w.totalSets} series · ${compactKg(w.totalVolume)} kg`
                        : w.durationSec > 0 && ` · ${formatDuration(w.durationSec)}`}
                    </span>
                  </span>
                  <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/historial" className="mt-1 flex min-h-11 items-center text-sm font-medium text-lime-accent hover:underline">
            Ver todo el historial
          </Link>
        </>
      )}
    </section>
  );
}

/** Solo se dice cuándo si no es de hoy: es lo que explica por qué sigue ahí. */
function StartedAt({ iso }: { iso: string }) {
  const [old] = useState(() => Date.now() - new Date(iso).getTime() > HALF_DAY_MS);
  return old ? <> Lo empezaste el {formatDate(iso, { day: "numeric", month: "long" })}.</> : null;
}
