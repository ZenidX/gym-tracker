"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { formatDate } from "@/infrastructure/ui/format";
import { normalizeHevy, parseCSV, routinesFromWorkouts, type ParsedWorkout } from "@/infrastructure/hevy/hevy";

type Analysis = {
  workouts: ParsedWorkout[];
  skipped: number;
  unmatched: string[];
  routines: ReturnType<typeof routinesFromWorkouts>;
};

const BATCH = 50;

export function HevyImport() {
  const router = useRouter();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [result, setResult] = useState<{ imported: number; duplicates: number; created: number } | null>(null);
  const [routineDone, setRoutineDone] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);
    setRoutineDone(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length === 0 || !("exercise_title" in rows[0])) {
        throw new Error("Ese CSV no tiene el formato de Hevy (falta la columna exercise_title)");
      }

      const { workouts, skipped } = normalizeHevy(rows);
      if (workouts.length === 0) throw new Error("No se ha encontrado ningún entrenamiento en el archivo");

      const unmatched = [
        ...new Set(workouts.flatMap((w) => w.exercises.filter((x) => !x.matched).map((x) => x.hevyName))),
      ].sort();

      setAnalysis({ workouts, skipped, unmatched, routines: routinesFromWorkouts(workouts) });
    } catch (err) {
      setAnalysis(null);
      setError(err instanceof Error ? err.message : "No se ha podido leer el archivo");
    }
  }

  async function importWorkouts() {
    if (!analysis) return;
    setError(null);
    setProgress("Importando…");

    const totals = { imported: 0, duplicates: 0, created: 0 };
    try {
      for (let i = 0; i < analysis.workouts.length; i += BATCH) {
        const batch = analysis.workouts.slice(i, i + BATCH).map((w) => ({
          title: w.title,
          startedAt: w.startedAt,
          finishedAt: w.finishedAt,
          durationSec: w.durationSec,
          notes: w.notes,
          exercises: w.exercises.map((e) => ({ name: e.name, notes: e.notes, sets: e.sets })),
        }));

        const res = await api<{ imported: number; duplicates: number; exercisesCreated: number }>(
          "/api/import/hevy",
          { method: "POST", json: { workouts: batch } },
        );
        totals.imported += res.imported;
        totals.duplicates += res.duplicates;
        totals.created += res.exercisesCreated;
        setProgress(`Importando… ${Math.min(i + BATCH, analysis.workouts.length)}/${analysis.workouts.length}`);
      }

      setResult(totals);
      setProgress(null);
      router.refresh();
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : "Error al importar");
    }
  }

  async function createRoutine() {
    if (!analysis || analysis.routines.length === 0) return;
    setError(null);
    try {
      const res = await api<{ id: string }>("/api/import/hevy/routines", {
        method: "POST",
        json: {
          name: "Rutina de Hevy",
          days: analysis.routines.slice(0, 14).map((r) => ({
            name: r.name,
            exercises: r.exercises.map((e) => ({
              name: e.name,
              targetSets: e.targetSets,
              targetRepsMin: e.targetRepsMin,
              targetRepsMax: e.targetRepsMax,
              targetWeight: e.targetWeight,
            })),
          })),
        },
      });
      setRoutineDone(res.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear la rutina");
    }
  }

  const first = analysis?.workouts[0];
  const last = analysis?.workouts.at(-1);

  return (
    <div className="space-y-5">
      <div className="card space-y-3">
        <h2 className="font-semibold">1. Exporta tus datos de Hevy</h2>
        <ol className="space-y-1.5 text-sm text-ink-300">
          <li>
            1. Abre Hevy y ve a <span className="text-ink-100">Perfil → Settings → Export &amp; Import Data</span>.
          </li>
          <li>
            2. Elige <span className="text-ink-100">Export Workout Data</span>. Te llega un CSV (por correo o
            descarga directa según la versión).
          </li>
          <li>3. Descárgalo en este dispositivo y súbelo aquí abajo.</li>
        </ol>
        <p className="text-xs text-ink-400">
          El archivo no sale de tu navegador hasta que confirmes: primero se analiza aquí y verás qué se va a
          importar.
        </p>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold">2. Sube el CSV</h2>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={onFile}
          className="w-full text-sm text-ink-300 file:mr-3 file:rounded-xl file:border-0 file:bg-ink-800 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-ink-100 hover:file:bg-ink-700"
        />
        {fileName && <p className="text-xs text-ink-400">{fileName}</p>}
        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      </div>

      {analysis && (
        <>
          <div className="card space-y-3">
            <h2 className="font-semibold">3. Revisa</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Entrenamientos" value={String(analysis.workouts.length)} />
              <Stat
                label="Series"
                value={String(
                  analysis.workouts.reduce((a, w) => a + w.exercises.reduce((b, e) => b + e.sets.length, 0), 0),
                )}
              />
              <Stat label="Desde" value={first ? formatDate(first.startedAt, { month: "short", year: "numeric" }) : "—"} />
              <Stat label="Hasta" value={last ? formatDate(last.startedAt, { month: "short", year: "numeric" }) : "—"} />
            </div>

            {analysis.unmatched.length > 0 && (
              <div className="rounded-xl border border-ink-700 bg-ink-800 p-3">
                <p className="text-sm font-medium">
                  {analysis.unmatched.length} ejercicios sin equivalencia en el catálogo
                </p>
                <p className="mt-0.5 text-xs text-ink-400">
                  Se crearán como ejercicios propios con su nombre de Hevy. No se pierde ningún dato; luego puedes
                  renombrarlos o fusionarlos a mano.
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {analysis.unmatched.slice(0, 12).map((n) => (
                    <span key={n} className="chip">
                      {n}
                    </span>
                  ))}
                  {analysis.unmatched.length > 12 && (
                    <span className="chip">+{analysis.unmatched.length - 12} más</span>
                  )}
                </div>
              </div>
            )}

            {analysis.skipped > 0 && (
              <p className="text-xs text-ink-400">{analysis.skipped} filas ignoradas (sin fecha o sin ejercicio).</p>
            )}

            <button onClick={importWorkouts} disabled={Boolean(progress)} className="btn-primary w-full">
              {progress ?? `Importar ${analysis.workouts.length} entrenamientos`}
            </button>

            {result && (
              <p className="rounded-lg bg-lime-accent/10 px-3 py-2 text-sm text-lime-accent">
                {result.imported} importados
                {result.duplicates > 0 && ` · ${result.duplicates} ya estaban`}
                {result.created > 0 && ` · ${result.created} ejercicios nuevos`}
              </p>
            )}
          </div>

          {analysis.routines.length > 0 && (
            <div className="card space-y-3">
              <div>
                <h2 className="font-semibold">4. Reconstruir tus rutinas</h2>
                <p className="mt-0.5 text-sm text-ink-400">
                  Hevy no exporta las rutinas como tales, pero guarda en cada sesión el nombre de la que usaste. Con
                  eso se puede rehacer: cada título repetido se convierte en un día, con los ejercicios y series de
                  la última vez que lo hiciste.
                </p>
              </div>

              <ul className="space-y-2">
                {analysis.routines.slice(0, 14).map((r) => (
                  <li key={r.name} className="rounded-xl border border-ink-700 bg-ink-800 p-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-medium">{r.name}</span>
                      <span className="shrink-0 text-xs text-ink-400">{r.sessions} sesiones</span>
                    </div>
                    <div className="mt-1 text-xs text-ink-400">
                      {r.exercises.map((e) => `${e.name} ${e.targetSets}×${e.targetRepsMin}-${e.targetRepsMax}`).join(" · ")}
                    </div>
                  </li>
                ))}
              </ul>

              <button
                onClick={createRoutine}
                disabled={!result || Boolean(routineDone)}
                className="btn-ghost w-full"
              >
                {routineDone ? "Rutina creada" : "Crear rutina con estos días"}
              </button>
              {!result && (
                <p className="text-xs text-ink-400">Importa primero los entrenamientos para poder crear la rutina.</p>
              )}
              {routineDone && (
                <a href={`/rutinas/${routineDone}`} className="btn-primary w-full">
                  Abrir la rutina
                </a>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-800 p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}
