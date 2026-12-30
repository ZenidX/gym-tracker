"use client";

import { cx } from "@/infrastructure/ui/format";
import type { SetPosition } from "@/domain/services/training/session-order";
import type { SessionExercise } from "./workout-session";

/** Toda la sesión de un vistazo: qué está hecho, dónde vas y qué queda. */
export function SessionOutline({
  exercises,
  current,
  onJump,
}: {
  exercises: SessionExercise[];
  current: SetPosition | null;
  onJump: (to: SetPosition) => void;
}) {
  return (
    <nav aria-label="Ejercicios de hoy" className="card p-2">
      <ol>
        {exercises.map((e, i) => {
          const done = e.sets.filter((s) => s.done).length;
          const complete = done === e.sets.length;
          const firstPending = e.sets.findIndex((s) => !s.done);
          return (
            <li key={`${e.exerciseId}-${i}`}>
              {e.block && exercises[i - 1]?.block !== e.block && (
                <div className="px-3 pb-1 pt-3 text-xs font-bold text-lime-accent">{e.block}</div>
              )}
              <button
                onClick={() => onJump({ ex: i, set: firstPending === -1 ? 0 : firstPending })}
                aria-current={current?.ex === i ? "step" : undefined}
                className={cx(
                  "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm",
                  current?.ex === i ? "bg-ink-700 font-semibold" : "hover:bg-ink-800",
                )}
              >
                <span className="min-w-0">
                  <span className="block">{e.name}</span>
                  <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-medium tabular-nums">
                    {e.sets.map((s, k) => (
                      <span key={k} className={s.done ? "text-lime-accent" : "text-ink-400"}>
                        {s.weight > 0 ? `${s.weight.toLocaleString("es-ES")} kg × ${s.reps}` : `× ${s.reps}`}
                      </span>
                    ))}
                  </span>
                </span>
                <span className={cx("shrink-0 tabular-nums", complete ? "font-semibold text-lime-accent" : "text-ink-400")}>
                  {done} de {e.sets.length}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
