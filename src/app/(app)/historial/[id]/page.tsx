import Link from "next/link";
import { BackLink } from "@/infrastructure/ui/back-link";
import { notFound } from "next/navigation";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Workout } from "@/infrastructure/persistence/mongoose/models";
import { bestE1RM, setsVolume } from "@/domain/services/training/set-metrics";
import { compactKg, formatClock, formatDate, formatDuration, round } from "@/infrastructure/ui/format";
import { container } from "@/infrastructure/container";
import { HideWorkoutToggle } from "@/infrastructure/ui/social/workout-actions";
import { ResumeWorkoutButton } from "@/infrastructure/ui/resume-workout-button";
import { DeleteWorkoutButton } from "@/infrastructure/ui/delete-workout-button";

export const dynamic = "force-dynamic";

type SetRow = {
  reps: number;
  weight: number;
  rpe: number | null;
  durationSec?: number | null;
  distanceKm?: number | null;
  done: boolean;
  warmup: boolean;
};

export default async function DetalleEntrenoPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUserPage();
  const { id } = await params;
  await dbConnect();

  const w = await Workout.findOne({ _id: id, userId: user._id }).lean();
  if (!w) notFound();

  const exercises = (w.exercises ?? []) as unknown as {
    exerciseId: unknown;
    name: string;
    muscleGroup: string;
    sets: SetRow[];
    notes: string;
  }[];

  const profile = await container().social.getOwnProfile.execute(String(user._id));
  const pending = exercises.flatMap((e) => e.sets ?? []).filter((s) => !s.done).length;

  return (
    <div className="space-y-5">
      <BackLink href="/historial" label="Historial" />

      <div>
        <h1 className="text-2xl font-bold tracking-tight">{w.title}</h1>
        <p className="text-sm text-ink-400">
          {formatDate(w.date, { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Duración" value={formatDuration(w.durationSec ?? 0)} />
        <Stat label="Series" value={String(w.totalSets ?? 0)} />
        <Stat label="Volumen" value={`${compactKg(w.totalVolume ?? 0)} kg`} />
      </div>

      {pending > 0 && <ResumeWorkoutButton id={String(w._id)} pending={pending} />}

      {w.notes && (
        <div className="card">
          <div className="label">Notas</div>
          <p className="whitespace-pre-wrap text-sm text-ink-300">{w.notes}</p>
        </div>
      )}

      <div className="space-y-3">
        {exercises.map((ex, i) => {
          const done = (ex.sets ?? []).filter((s) => s.done);
          return (
            <div key={`${String(ex.exerciseId)}-${i}`} className="card space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{ex.name}</div>
                  <div className="text-xs capitalize text-ink-400">{ex.muscleGroup}</div>
                </div>
                <div className="shrink-0 text-right text-xs text-ink-400">
                  <div>{compactKg(setsVolume(ex.sets ?? []))} kg</div>
                  <div>1RM est. {round(bestE1RM(ex.sets ?? []))} kg</div>
                </div>
              </div>

              {done.length === 0 ? (
                <p className="text-sm text-ink-400">Sin series completadas.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-ink-400">
                      <th className="w-8 pb-1 text-left font-semibold">#</th>
                      <th className="pb-1 text-left font-semibold">kg</th>
                      <th className="pb-1 text-left font-semibold">reps</th>
                      <th className="pb-1 text-right font-semibold">rpe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {done.map((s, si) => (
                      <tr key={si} className="border-t border-ink-800">
                        <td className="py-1.5 text-ink-400">{s.warmup ? "W" : si + 1}</td>
                        {s.durationSec && !s.reps ? (
                          <td colSpan={2} className="py-1.5 tabular-nums">
                            {formatClock(s.durationSec)}
                            {s.distanceKm ? ` · ${s.distanceKm} km` : ""}
                          </td>
                        ) : (
                          <>
                            <td className="py-1.5 tabular-nums">{s.weight || "—"}</td>
                            <td className="py-1.5 tabular-nums">{s.reps || "—"}</td>
                          </>
                        )}
                        <td className="py-1.5 text-right tabular-nums text-ink-400">{s.rpe ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          );
        })}
      </div>

      {profile && <HideWorkoutToggle id={String(w._id)} initial={w.hiddenFromPeople === true} />}

      <DeleteWorkoutButton id={String(w._id)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}
