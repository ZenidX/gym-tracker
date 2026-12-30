"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/infrastructure/http/client";
import { compactKg, formatDate, round } from "@/infrastructure/ui/format";
import { MuscleSetsChart, TrendLineChart, WeeklyVolumeChart } from "./charts";

type Stats = {
  summary: {
    workouts7: number;
    workouts30: number;
    volume30: number;
    sets30: number;
    minutes30: number;
    streakWeeks: number;
    totalWorkouts: number;
  };
  weeks: { week: string; label: string; volume: number; sets: number; workouts: number }[];
  muscles: { muscleGroup: string; sets: number }[];
  prs: { exerciseId: string; name: string; bestE1RM: number; bestWeight: number; bestReps: number; date: string }[];
  bodyWeight: { date: string; weightKg: number | null }[];
};

type ExercisePoint = { date: string; e1rm: number; topWeight: number; volume: number };

export function ProgressView() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
  const [points, setPoints] = useState<ExercisePoint[] | null>(null);

  useEffect(() => {
    api<Stats>("/api/stats")
      .then((s) => {
        setStats(s);
        if (s.prs[0]) setSelected({ id: s.prs[0].exerciseId, name: s.prs[0].name });
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setPoints(null);
    api<{ points: ExercisePoint[] }>(`/api/stats/exercise?id=${selected.id}`)
      .then((r) => setPoints(r.points))
      .catch(() => setPoints([]));
  }, [selected]);

  const exerciseSeries = useMemo(
    () =>
      (points ?? []).map((p) => ({
        label: formatDate(p.date, { day: "2-digit", month: "short" }),
        e1rm: p.e1rm,
      })),
    [points],
  );

  const weightSeries = useMemo(
    () =>
      (stats?.bodyWeight ?? [])
        .filter((b) => b.weightKg != null)
        .map((b) => ({ label: formatDate(b.date, { day: "2-digit", month: "short" }), peso: b.weightKg as number })),
    [stats],
  );

  if (error) return <p className="card text-sm text-red-300">{error}</p>;
  if (!stats) return <p className="text-sm text-ink-400">Cargando…</p>;

  const hasData = stats.summary.totalWorkouts > 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Progreso</h1>

      {!hasData && (
        <p className="card text-sm text-ink-400">
          Aún no hay entrenamientos finalizados. Las gráficas aparecen cuando registres el primero.
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Sesiones (30d)" value={String(stats.summary.workouts30)} />
        <Stat label="Series (30d)" value={String(stats.summary.sets30)} />
        <Stat label="Volumen (30d)" value={`${compactKg(stats.summary.volume30)} kg`} />
        <Stat label="Tiempo (30d)" value={`${Math.round(stats.summary.minutes30 / 60)} h`} />
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">Volumen por semana</h2>
        <p className="mb-3 text-xs text-ink-400">Kg totales levantados en las últimas 12 semanas.</p>
        <WeeklyVolumeChart data={stats.weeks} />
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">Series por grupo muscular</h2>
        <p className="mb-3 text-xs text-ink-400">Series efectivas de los últimos 30 días.</p>
        {stats.muscles.length === 0 ? (
          <p className="text-sm text-ink-400">Sin datos en los últimos 30 días.</p>
        ) : (
          <MuscleSetsChart data={stats.muscles} />
        )}
      </section>

      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">1RM estimado</h2>
            <p className="text-xs text-ink-400">Fórmula de Epley sobre la mejor serie de cada sesión.</p>
          </div>
          {stats.prs.length > 0 && (
            <select
              className="input w-auto py-1.5 text-sm"
              value={selected?.id ?? ""}
              onChange={(e) => {
                const pr = stats.prs.find((p) => p.exerciseId === e.target.value);
                if (pr) setSelected({ id: pr.exerciseId, name: pr.name });
              }}
            >
              {stats.prs.map((p) => (
                <option key={p.exerciseId} value={p.exerciseId}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {stats.prs.length === 0 ? (
          <p className="text-sm text-ink-400">Sin ejercicios registrados todavía.</p>
        ) : points === null ? (
          <p className="text-sm text-ink-400">Cargando…</p>
        ) : exerciseSeries.length < 2 ? (
          <p className="text-sm text-ink-400">Hacen falta al menos dos sesiones con este ejercicio.</p>
        ) : (
          <TrendLineChart data={exerciseSeries} dataKey="e1rm" unit="kg" />
        )}
      </section>

      <section className="card">
        <h2 className="mb-1 font-semibold">Peso corporal</h2>
        <p className="mb-3 text-xs text-ink-400">Registros de la sección Cuerpo.</p>
        {weightSeries.length < 2 ? (
          <p className="text-sm text-ink-400">Registra al menos dos pesos para ver la tendencia.</p>
        ) : (
          <TrendLineChart data={weightSeries} dataKey="peso" unit="kg" />
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">Récords</h2>
        {stats.prs.length === 0 ? (
          <p className="card text-sm text-ink-400">Sin récords todavía.</p>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-800 text-left text-[10px] uppercase tracking-wide text-ink-400">
                  <th className="px-4 py-2.5 font-semibold">Ejercicio</th>
                  <th className="px-2 py-2.5 text-right font-semibold">Mejor serie</th>
                  <th className="px-4 py-2.5 text-right font-semibold">1RM est.</th>
                </tr>
              </thead>
              <tbody>
                {stats.prs.map((p) => (
                  <tr key={p.exerciseId} className="border-b border-ink-800/70 last:border-0">
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-ink-400">{formatDate(p.date)}</div>
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">
                      {p.bestWeight} kg × {p.bestReps}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{round(p.bestE1RM)} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 text-xl font-bold">{value}</div>
    </div>
  );
}
