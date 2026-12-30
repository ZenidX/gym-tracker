import Link from "next/link";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Workout } from "@/infrastructure/persistence/mongoose/models";
import { compactKg, formatDate, formatDuration } from "@/infrastructure/ui/format";
import { ProgressTabs } from "@/infrastructure/ui/progress-tabs";
import { IconChevron } from "@/infrastructure/ui/icons";

export const dynamic = "force-dynamic";

export default async function HistorialPage() {
  const user = await requireUserPage();
  await dbConnect();

  const workouts = await Workout.find({ userId: user._id, status: "finalizado" })
    .sort({ date: -1 })
    .limit(100)
    .lean();

  const byMonth = new Map<string, typeof workouts>();
  for (const w of workouts) {
    const key = new Date(w.date).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key)!.push(w);
  }

  return (
    <div className="space-y-6">
      <ProgressTabs />
      <h1 className="text-2xl font-bold tracking-tight">Historial</h1>

      {workouts.length === 0 && <p className="card text-sm text-ink-400">Todavía no hay entrenamientos.</p>}

      {[...byMonth.entries()].map(([month, list]) => (
        <section key={month}>
          <h2 className="mb-2 text-sm font-semibold capitalize text-ink-400">{month}</h2>
          <ul className="space-y-2">
            {list.map((w) => (
              <li key={String(w._id)}>
                <Link
                  href={`/historial/${w._id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-ink-700/70 bg-ink-850 px-4 py-3 hover:border-ink-600"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{w.title}</div>
                    <div className="text-xs text-ink-400">
                      {formatDate(w.date, { weekday: "short", day: "2-digit", month: "short" })} · {w.totalSets} series ·{" "}
                      {compactKg(w.totalVolume ?? 0)} kg · {formatDuration(w.durationSec ?? 0)}
                    </div>
                  </div>
                  <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
