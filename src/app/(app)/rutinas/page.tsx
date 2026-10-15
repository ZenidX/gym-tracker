import Link from "next/link";
import { requireUserPage } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Routine } from "@/lib/models";
import { NewRoutineButton, RoutineActions } from "@/components/routine-actions";
import { IconChevron } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function RutinasPage() {
  const user = await requireUserPage();
  await dbConnect();

  const routines = await Routine.find({ userId: user._id, archived: false }).sort({ updatedAt: -1 }).lean();
  const activeId = user.activeRoutineId ? String(user.activeRoutineId) : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Rutinas</h1>
        <NewRoutineButton />
      </div>

      {routines.length === 0 ? (
        <div className="card space-y-2">
          <p className="font-medium">Todavía no tienes rutinas</p>
          <p className="text-sm text-ink-400">
            Una rutina agrupa días (por ejemplo: Empuje, Tirón, Pierna) con sus ejercicios y series objetivo. Al
            entrenar, la sesión se precarga desde el día que elijas.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {routines.map((r) => {
            const id = String(r._id);
            const totalEx = (r.days ?? []).reduce(
              (a: number, d: Record<string, unknown>) => a + (d.exercises as unknown[]).length,
              0,
            );
            return (
              <li key={id} className="card space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/rutinas/${id}`} className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold">{r.name}</span>
                      {id === activeId && (
                        <span className="chip border-lime-accent/40 bg-lime-accent/10 text-lime-accent">activa</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-ink-400">
                      {(r.days ?? []).length} días · {totalEx} ejercicios
                    </div>
                    {r.description && <p className="mt-1 text-sm text-ink-300">{r.description}</p>}
                  </Link>
                  <IconChevron className="mt-1 h-5 w-5 shrink-0 text-ink-400" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(r.days ?? []).map((d: Record<string, unknown>) => (
                    <span key={String(d._id)} className="chip">
                      {String(d.name)}
                    </span>
                  ))}
                </div>

                <RoutineActions id={id} active={id === activeId} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
