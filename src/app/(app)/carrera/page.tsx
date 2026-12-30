import Link from "next/link";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Workout } from "@/infrastructure/persistence/mongoose/models";
import { BackLink } from "@/infrastructure/ui/back-link";
import { IconCheck, IconChevron } from "@/infrastructure/ui/icons";
import { RUN_PLAN, plannedSeconds, stepsFor } from "@/domain/value_objects/training/run-plan";
import { runDayName } from "@/application/use_cases/training/log-run";
import { cx, formatDuration } from "@/infrastructure/ui/format";

export const dynamic = "force-dynamic";

export default async function CarreraPage() {
  const user = await requireUserPage();
  await dbConnect();

  const names = RUN_PLAN.map((d) => runDayName(d.day));
  const done = new Set<string>(
    await Workout.distinct("dayName", { userId: user._id, status: "finalizado", dayName: { $in: names } }),
  );
  const next = RUN_PLAN.find((d) => !done.has(runDayName(d.day)))?.day ?? null;

  return (
    <div className="space-y-5">
      <BackLink href="/rutinas" label="Mi plan" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Carrera</h1>
        <p className="mt-1 text-sm text-ink-400">
          {next ? `Te toca el día ${next} de ${RUN_PLAN.length}.` : "Plan completo. Puedes repetir el día que quieras."}
        </p>
      </div>

      <ul className="space-y-2">
        {RUN_PLAN.map((d) => {
          const isDone = done.has(runDayName(d.day));
          return (
            <li key={d.day}>
              <Link
                href={`/carrera/${d.day}`}
                className={cx(
                  "card flex items-center gap-3",
                  d.day === next && "border-lime-accent/50 bg-lime-accent/10",
                )}
              >
                <span
                  className={cx(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                    isDone ? "bg-lime-accent text-ink-950" : "bg-ink-800 text-ink-300",
                  )}
                >
                  {isDone ? <IconCheck className="h-4 w-4" /> : d.day}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{d.summary}</span>
                  <span className="text-xs text-ink-400">
                    Día {d.day} · unos {formatDuration(plannedSeconds(stepsFor(d, true)))} con calentamiento
                    {isDone && " · hecho"}
                  </span>
                </span>
                <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
