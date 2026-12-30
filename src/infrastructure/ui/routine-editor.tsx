"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { IconPlus, IconTrash } from "./icons";
import { ExercisePicker, type PickerExercise } from "./exercise-picker";

export type RoutineExercise = {
  exerciseId: string;
  name: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetWeight: number | null;
  restSec: number;
  notes: string;
  /** Mismo nombre en ejercicios seguidos = circuito. */
  block?: string;
};

export type RoutineDay = {
  id?: string;
  name: string;
  exercises: RoutineExercise[];
  warmup?: { text: string; url: string }[];
};

export type RoutineData = {
  id: string;
  name: string;
  description: string;
  includesRunning: boolean;
  days: RoutineDay[];
};

export function RoutineEditor({ initial }: { initial: RoutineData }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [includesRunning, setIncludesRunning] = useState(initial.includesRunning);
  const [days, setDays] = useState<RoutineDay[]>(initial.days);
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function mutate(fn: (draft: RoutineDay[]) => RoutineDay[]) {
    setDays((prev) => fn(structuredClone(prev)));
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api(`/api/routines/${initial.id}`, {
        method: "PATCH",
        json: { name, description, includesRunning, days, daysPerWeek: Math.max(1, days.length) },
      });
      setSavedAt(new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  }

  function addExercise(ex: PickerExercise) {
    const dayIdx = pickerFor;
    setPickerFor(null);
    if (dayIdx === null) return;
    mutate((draft) => {
      draft[dayIdx].exercises.push({
        exerciseId: ex.id,
        name: ex.name,
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetWeight: null,
        restSec: 90,
        notes: "",
      });
      return draft;
    });
  }

  return (
    <div className="space-y-5">
      <div className="card space-y-3">
        <div>
          <label className="label" htmlFor="rname">
            Nombre
          </label>
          <input id="rname" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="rdesc">
            Descripción
          </label>
          <textarea
            id="rdesc"
            rows={2}
            className="input resize-y"
            placeholder="Objetivo, frecuencia, progresión…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={includesRunning}
            onChange={(e) => setIncludesRunning(e.target.checked)}
            className="h-5 w-5 accent-lime-accent"
          />
          Alternar con un día de carrera
        </label>
      </div>

      {days.map((day, dayIdx) => (
        <div key={dayIdx} className="card space-y-3">
          <div className="flex items-center gap-2">
            <input
              className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none"
              value={day.name}
              onChange={(e) =>
                mutate((draft) => {
                  draft[dayIdx].name = e.target.value;
                  return draft;
                })
              }
            />
            <button
              onClick={() =>
                mutate((draft) => {
                  draft.splice(dayIdx, 1);
                  return draft;
                })
              }
              className="rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-red-300"
              aria-label="Quitar día"
            >
              <IconTrash className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2">
            {day.exercises.map((ex, exIdx) => (
              <div key={`${ex.exerciseId}-${exIdx}`} className="rounded-xl border border-ink-700 bg-ink-800 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 truncate text-sm font-medium">{ex.name}</div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() =>
                        mutate((draft) => {
                          if (exIdx === 0) return draft;
                          const [item] = draft[dayIdx].exercises.splice(exIdx, 1);
                          draft[dayIdx].exercises.splice(exIdx - 1, 0, item);
                          return draft;
                        })
                      }
                      disabled={exIdx === 0}
                      className="rounded-lg px-2 py-1 text-xs text-ink-400 hover:bg-ink-700 disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() =>
                        mutate((draft) => {
                          if (exIdx === draft[dayIdx].exercises.length - 1) return draft;
                          const [item] = draft[dayIdx].exercises.splice(exIdx, 1);
                          draft[dayIdx].exercises.splice(exIdx + 1, 0, item);
                          return draft;
                        })
                      }
                      disabled={exIdx === day.exercises.length - 1}
                      className="rounded-lg px-2 py-1 text-xs text-ink-400 hover:bg-ink-700 disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      onClick={() =>
                        mutate((draft) => {
                          draft[dayIdx].exercises.splice(exIdx, 1);
                          return draft;
                        })
                      }
                      className="rounded-lg px-2 py-1 text-xs text-ink-400 hover:bg-ink-700 hover:text-red-300"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-4 gap-2">
                  <NumField
                    label="series"
                    value={ex.targetSets}
                    onChange={(v) =>
                      mutate((draft) => {
                        draft[dayIdx].exercises[exIdx].targetSets = v;
                        return draft;
                      })
                    }
                  />
                  <NumField
                    label="rep min"
                    value={ex.targetRepsMin}
                    onChange={(v) =>
                      mutate((draft) => {
                        draft[dayIdx].exercises[exIdx].targetRepsMin = v;
                        return draft;
                      })
                    }
                  />
                  <NumField
                    label="rep max"
                    value={ex.targetRepsMax}
                    onChange={(v) =>
                      mutate((draft) => {
                        draft[dayIdx].exercises[exIdx].targetRepsMax = v;
                        return draft;
                      })
                    }
                  />
                  <NumField
                    label="desc. s"
                    value={ex.restSec}
                    onChange={(v) =>
                      mutate((draft) => {
                        draft[dayIdx].exercises[exIdx].restSec = v;
                        return draft;
                      })
                    }
                  />
                </div>
                <label className="mt-2 flex items-center gap-2 text-[10px] uppercase tracking-wide text-ink-400">
                  circuito
                  <input
                    value={ex.block ?? ""}
                    maxLength={40}
                    placeholder="suelto"
                    onChange={(e) =>
                      mutate((draft) => {
                        draft[dayIdx].exercises[exIdx].block = e.target.value;
                        return draft;
                      })
                    }
                    className="h-9 min-w-0 flex-1 rounded-lg border border-ink-700 bg-ink-900 px-2 text-sm normal-case tracking-normal text-ink-100"
                  />
                </label>
              </div>
            ))}

            {day.exercises.length === 0 && <p className="text-sm text-ink-400">Sin ejercicios en este día.</p>}
          </div>

          <button onClick={() => setPickerFor(dayIdx)} className="btn-ghost w-full py-2 text-xs">
            <IconPlus className="h-4 w-4" />
            Añadir ejercicio
          </button>
        </div>
      ))}

      <button
        onClick={() => mutate((draft) => [...draft, { name: `Día ${draft.length + 1}`, exercises: [] }])}
        className="btn-ghost w-full"
      >
        <IconPlus className="h-5 w-5" />
        Añadir día
      </button>

      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <div className="sticky bottom-24 z-20 md:bottom-6">
        <button onClick={save} disabled={saving} className="btn-primary w-full py-3 shadow-lg">
          {saving ? "Guardando…" : savedAt ? `Guardado ${savedAt} · Guardar de nuevo` : "Guardar rutina"}
        </button>
      </div>

      <ExercisePicker open={pickerFor !== null} onClose={() => setPickerFor(null)} onPick={addExercise} />
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-wide text-ink-400">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="h-9 w-full rounded-lg border border-ink-700 bg-ink-900 px-2 text-center text-sm"
      />
    </label>
  );
}
