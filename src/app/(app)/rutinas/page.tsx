import Link from "next/link";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import type { RoutineDto } from "@/application/dtos/training/routine-dto";
import { NewRoutineButton, RoutineActions, StarterPlanButton } from "@/infrastructure/ui/routine-actions";
import { IconChevron } from "@/infrastructure/ui/icons";

export const dynamic = "force-dynamic";

export default async function MiPlanPage() {
  const user = await requireUserPage();
  const routines = await container().training.listRoutines.execute({
    user_id: String(user._id),
    active_routine_id: user.activeRoutineId ? String(user.activeRoutineId) : null,
  });
  const active = routines.find((r) => r.active);
  const others = routines.filter((r) => !r.active);

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {active ? (
        <section className="space-y-4">
          <div>
            <p className="text-sm text-ink-400">Mi plan</p>
            <h1 className="text-2xl font-bold tracking-tight">{active.name}</h1>
            {active.description && <p className="mt-2 text-sm text-ink-300">{active.description}</p>}
          </div>
          <ol className="space-y-2">
            {active.days.map((d) => (
              <li key={d.id}>
                <details className="card">
                  <summary className="flex min-h-7 cursor-pointer items-center justify-between gap-3">
                    <span className="font-semibold">{d.name}</span>
                    <span className="text-sm text-ink-400">{d.exercises.length} ejercicios</span>
                  </summary>
                  <Exercises exercises={d.exercises} />
                </details>
              </li>
            ))}
            {active.includesRunning && (
              <li>
                <Link href="/carrera" className="card flex items-center justify-between gap-3">
                  <span className="font-semibold">Carrera</span>
                  <span className="flex items-center gap-1 text-sm text-ink-400">
                    12 sesiones <IconChevron className="h-5 w-5" />
                  </span>
                </Link>
              </li>
            )}
          </ol>
          <Link href={`/rutinas/${active.id}`} className="btn-ghost w-full">
            Cambiar algo
          </Link>
        </section>
      ) : (
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mi plan</h1>
          <p className="mt-2 text-sm text-ink-300">
            {others.length ? "Elige uno de estos para que cada día te diga qué toca." : "Empieza con uno de cuerpo entero, dos días que se alternan, o crea el tuyo."}
          </p>
          {others.length === 0 && (
            <div className="mt-4">
              <StarterPlanButton />
            </div>
          )}
        </div>
      )}

      <details open={!active}>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm text-ink-400">
          Otros planes{others.length > 0 && ` (${others.length})`}
        </summary>
        <div className="mt-2 space-y-3">
          {others.map((r) => (
            <div key={r.id} className="card space-y-3">
              <Link href={`/rutinas/${r.id}`} className="flex items-center justify-between gap-3">
                <span>
                  <span className="block font-semibold">{r.name}</span>
                  <span className="text-xs text-ink-400">{r.days.map((d) => d.name).join(" · ")}</span>
                </span>
                <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
              </Link>
              <RoutineActions id={r.id} active={false} />
            </div>
          ))}
          <NewRoutineButton />
        </div>
      </details>
    </div>
  );
}

function Exercises({ exercises }: { exercises: RoutineDto["days"][number]["exercises"] }) {
  return (
    <ul className="mt-3 space-y-1.5 text-sm">
      {exercises.map((e, i) => (
        <li key={`${e.exerciseId}-${i}`}>
          {e.block && exercises[i - 1]?.block !== e.block && (
            <div className="pb-1 pt-2 text-xs font-bold text-lime-accent">{e.block}</div>
          )}
          <div className="flex justify-between gap-3 text-ink-300">
            <span>{e.name}</span>
            <span className="shrink-0 tabular-nums text-ink-400">
              {e.targetSets} × {e.targetRepsMin === e.targetRepsMax ? e.targetRepsMin : `${e.targetRepsMin}-${e.targetRepsMax}`}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
