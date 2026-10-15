import Link from "next/link";
import { requireUserPage } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Routine, Workout } from "@/lib/models";
import { StartDayButton } from "@/components/start-day-button";
import { StartEmptyButton } from "@/components/start-empty-button";
import { IconChevron } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function EntrenarPage() {
  const user = await requireUserPage();
  await dbConnect();

  const [active, routines] = await Promise.all([
    Workout.findOne({ userId: user._id, status: "activo" }).lean(),
    Routine.find({ userId: user._id, archived: false }).sort({ updatedAt: -1 }).lean(),
  ]);

  const activeRoutineId = user.activeRoutineId ? String(user.activeRoutineId) : null;
  const sorted = [...routines].sort((a, b) =>
    String(a._id) === activeRoutineId ? -1 : String(b._id) === activeRoutineId ? 1 : 0,
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Entrenar</h1>

      {active && (
        <Link
          href={`/entrenar/${active._id}`}
          className="flex items-center justify-between rounded-2xl border border-lime-accent/40 bg-lime-accent/10 p-4"
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-lime-accent">En curso</div>
            <div className="mt-1 font-semibold">{active.title}</div>
          </div>
          <IconChevron className="h-6 w-6 text-lime-accent" />
        </Link>
      )}

      <div className="card flex items-center justify-between gap-3">
        <div>
          <div className="font-medium">Entrenamiento libre</div>
          <div className="text-sm text-ink-400">Sin rutina: añade ejercicios sobre la marcha.</div>
        </div>
        <StartEmptyButton disabled={Boolean(active)} />
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">Desde una rutina</h2>

        {sorted.length === 0 ? (
          <p className="card text-sm text-ink-400">
            No tienes rutinas.{" "}
            <Link href="/rutinas" className="text-lime-accent hover:underline">
              Crea la primera
            </Link>
            .
          </p>
        ) : (
          <div className="space-y-3">
            {sorted.map((r) => (
              <div key={String(r._id)} className="card space-y-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{r.name}</span>
                  {String(r._id) === activeRoutineId && (
                    <span className="chip border-lime-accent/40 bg-lime-accent/10 text-lime-accent">activa</span>
                  )}
                </div>
                <div className="space-y-2">
                  {(r.days ?? []).map((d: Record<string, unknown>, i: number) => (
                    <div
                      key={String(d._id)}
                      className="flex items-center justify-between gap-3 rounded-xl bg-ink-800 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{String(d.name)}</div>
                        <div className="text-xs text-ink-400">{(d.exercises as unknown[]).length} ejercicios</div>
                      </div>
                      <StartDayButton
                        routineId={String(r._id)}
                        dayId={String(d._id)}
                        dayIndex={i}
                        disabled={Boolean(active)}
                      />
                    </div>
                  ))}
                  {(r.days ?? []).length === 0 && <p className="text-sm text-ink-400">Sin días definidos.</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
