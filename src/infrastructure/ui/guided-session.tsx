"use client";

import Image from "next/image";
import { inCircuit, sessionOrder, type SetPosition } from "@/domain/services/training/session-order";
import { stepFor } from "@/domain/services/training/progression-service";
import { compactKg, round } from "@/infrastructure/ui/format";
import { CircuitMode } from "./circuit-mode";
import { splitNotes, VideoLink } from "./video-link";
import type { SessionExercise, SessionSet } from "./workout-session";

type Props = {
  exercises: SessionExercise[];
  position: SetPosition | null;
  volume: number;
  rounds: boolean;
  onRoundsChange: (rounds: boolean) => void;
  finishing: boolean;
  onChange: (patch: Partial<SessionSet>) => void;
  onDone: () => void;
  onUndo: () => void;
  onRest: () => void;
  onMove: (to: SetPosition) => void;
  onFinish: () => void;
  onShowSheet: () => void;
};

/** Una serie por pantalla: qué ejercicio, cuánto peso, cuántas veces, hecho. */
export function GuidedSession({ exercises, position, volume, rounds, onRoundsChange, finishing, onChange, onDone, onUndo, onRest, onMove, onFinish, onShowSheet }: Props) {
  const order = sessionOrder(exercises, rounds);
  const doneCount = order.filter((p) => exercises[p.ex].sets[p.set].done).length;

  if (!position) {
    return (
      <div className="space-y-6 py-8 text-center">
        <h2 className="text-3xl font-bold">Has terminado</h2>
        <p className="text-ink-300">
          {doneCount} series{volume > 0 && ` y ${compactKg(volume)} kg levantados`}.
        </p>
        <button onClick={onFinish} disabled={finishing} className="btn-primary w-full py-5 text-lg">
          {finishing ? "Guardando…" : "Guardar entrenamiento"}
        </button>
      </div>
    );
  }

  const ex = exercises[position.ex];
  const set = ex.sets[position.set];
  const at = order.findIndex((p) => p.ex === position.ex && p.set === position.set);
  const previous = order[at - 1];
  const following = order.slice(at + 1).find((p) => p.ex !== position.ex && !exercises[p.ex].sets[p.set].done);
  const { note, video } = splitNotes(ex.notes);
  const showWeight = !ex.isBodyweight || set.weight > 0;

  return (
    <div className="space-y-4">
      <div
        role="progressbar"
        aria-label="Series hechas"
        aria-valuemin={0}
        aria-valuenow={doneCount}
        aria-valuemax={order.length}
        className="h-1.5 overflow-hidden rounded-full bg-ink-800"
      >
        <div className="h-full bg-lime-accent" style={{ width: `${(doneCount / order.length) * 100}%` }} />
      </div>

      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-lime-accent">
              {ex.block && `${ex.block} · `}{rounds && inCircuit(exercises, position.ex) ? "vuelta" : ex.block ? "serie" : "Serie"} {position.set + 1} de {ex.sets.length}
            </p>
            <h2 className="mt-1 text-3xl font-bold leading-tight tracking-tight">{ex.name}</h2>
          </div>
          {ex.image && (
            <button
              onClick={onShowSheet}
              aria-label={`Cómo se hace: ${ex.name}`}
              className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-ink-800"
            >
              <Image src={ex.image} alt="" fill sizes="112px" className="object-cover" />
            </button>
          )}
        </div>
        {inCircuit(exercises, position.ex) && <CircuitMode rounds={rounds} onChange={onRoundsChange} />}
        {note && <p className="mt-2 text-sm text-ink-300">{note}</p>}
        {position.set === 0 && ex.suggestion && <p className="mt-2 text-sm text-ink-400">{ex.suggestion}</p>}
        {video && <VideoLink url={video} />}
      </div>

      <div className={showWeight ? "grid grid-cols-2 gap-3" : ""}>
        {showWeight && (
          <Stepper label="Kilos" max={2000} value={set.weight} step={Math.min(2.5, stepFor(set.weight || 10))} onChange={(weight) => onChange({ weight })} />
        )}
        <Stepper label="Repeticiones" max={1000} value={set.reps} step={1} onChange={(reps) => onChange({ reps })} />
      </div>

      {set.done ? (
        <div className="space-y-3">
          <p className="text-center font-semibold text-lime-accent">Esta serie ya está hecha</p>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={onUndo} className="btn-ghost py-4">
              No la he hecho
            </button>
            <button onClick={onDone} className="btn-primary py-4">
              Ir a la siguiente
            </button>
          </div>
        </div>
      ) : (
        <button onClick={onDone} className="btn-primary w-full py-5 text-xl">
          Hecho
        </button>
      )}

      <button onClick={onRest} className="btn-ghost w-full py-3">
        Descansar
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => previous && onMove(previous)} disabled={!previous} className="btn-ghost py-3">
          Anterior
        </button>
        <button onClick={() => following && onMove(following)} disabled={!following} className="btn-ghost py-3">
          Saltar ejercicio
        </button>
      </div>
    </div>
  );
}

function Stepper({ label, value, step, max, onChange }: { label: string; value: number; step: number; max: number; onChange: (v: number) => void }) {
  const id = `stepper-${label}`;
  const move = (by: number) => onChange(Math.min(max, Math.max(0, round(value + by, 2))));
  return (
    <div className="card p-3 text-center">
      <label htmlFor={id} className="text-xs font-medium text-ink-400">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step="any"
        min={0}
        value={value || ""}
        placeholder="0"
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(Math.min(max, Math.max(0, Number(e.target.value) || 0)))}
        className="w-full bg-transparent py-1 text-center text-4xl font-black tabular-nums outline-none"
      />
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => move(-step)} aria-label={`Bajar ${label.toLowerCase()}`} className="btn-ghost h-12 text-xl">
          −
        </button>
        <button onClick={() => move(step)} aria-label={`Subir ${label.toLowerCase()}`} className="btn-ghost h-12 text-xl">
          +
        </button>
      </div>
    </div>
  );
}
