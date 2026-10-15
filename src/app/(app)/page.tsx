import Link from "next/link";
import { requireUserPage } from "@/lib/auth";
import { getDashboard } from "@/lib/queries";
import { compactKg, formatDate, formatDuration } from "@/lib/utils";
import { IconChevron, IconDumbbell, IconFlame, IconPlus } from "@/components/icons";
import { StartDayButton } from "@/components/start-day-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUserPage();
  const data = await getDashboard(String(user._id), user.activeRoutineId ? String(user.activeRoutineId) : null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Hola, {user.name.split(" ")[0]}</h1>
        <p className="text-sm text-ink-400">
          {data.stats.week === 0
            ? "Aún no has entrenado esta semana."
            : `${data.stats.week} ${data.stats.week === 1 ? "sesión" : "sesiones"} esta semana.`}
        </p>
      </div>

      {data.active ? (
        <Link
          href={`/entrenar/${data.active.id}`}
          className="flex items-center justify-between rounded-2xl border border-lime-accent/40 bg-lime-accent/10 p-4"
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-lime-accent">En curso</div>
            <div className="mt-1 font-semibold">{data.active.title}</div>
            <div className="text-xs text-ink-400">Empezado {formatDate(data.active.startedAt, { hour: "2-digit", minute: "2-digit" })}</div>
          </div>
          <IconChevron className="h-6 w-6 text-lime-accent" />
        </Link>
      ) : (
        <Link href="/entrenar" className="btn-primary w-full py-3.5 text-base">
          <IconDumbbell className="h-5 w-5" />
          Empezar entrenamiento
        </Link>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Sesiones (30d)" value={String(data.stats.month)} />
        <Stat label="Series (30d)" value={String(data.stats.monthSets)} />
        <Stat label="Volumen semana" value={`${compactKg(data.stats.weekVolume)} kg`} />
        <Stat
          label="Racha"
          value={`${data.stats.streak} sem`}
          icon={data.stats.streak > 0 ? <IconFlame className="h-4 w-4 text-orange-400" /> : undefined}
        />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">Rutina activa</h2>
          <Link href="/rutinas" className="text-sm text-lime-accent hover:underline">
            Ver rutinas
          </Link>
        </div>

        {data.routine ? (
          <div className="card space-y-3">
            <div className="font-semibold">{data.routine.name}</div>
            <div className="space-y-2">
              {data.routine.days.map((d: { id: string; name: string; count: number }, i: number) => (
                <div key={d.id} className="flex items-center justify-between gap-3 rounded-xl bg-ink-800 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{d.name}</div>
                    <div className="text-xs text-ink-400">{d.count} ejercicios</div>
                  </div>
                  <StartDayButton
                    routineId={data.routine!.id}
                    dayId={d.id}
                    dayIndex={i}
                    disabled={Boolean(data.active)}
                  />
                </div>
              ))}
              {data.routine.days.length === 0 && (
                <p className="text-sm text-ink-400">Esta rutina todavía no tiene días definidos.</p>
              )}
            </div>
          </div>
        ) : (
          <Link href="/rutinas" className="card flex items-center justify-between hover:border-ink-600">
            <div>
              <div className="font-medium">Sin rutina activa</div>
              <div className="text-sm text-ink-400">Crea una rutina y actívala para entrenar guiado.</div>
            </div>
            <IconPlus className="h-5 w-5 text-lime-accent" />
          </Link>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">Últimos entrenamientos</h2>
          <Link href="/historial" className="text-sm text-lime-accent hover:underline">
            Historial
          </Link>
        </div>

        {data.recent.length === 0 ? (
          <p className="card text-sm text-ink-400">Todavía no hay entrenamientos registrados.</p>
        ) : (
          <ul className="space-y-2">
            {data.recent.map((w) => (
              <li key={w.id}>
                <Link
                  href={`/historial/${w.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-ink-700/70 bg-ink-850 px-4 py-3 hover:border-ink-600"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{w.title}</div>
                    <div className="text-xs text-ink-400">
                      {formatDate(w.date)} · {w.totalSets} series · {compactKg(w.totalVolume)} kg ·{" "}
                      {formatDuration(w.durationSec)}
                    </div>
                  </div>
                  <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 flex items-center gap-1.5 text-xl font-bold">
        {value}
        {icon}
      </div>
    </div>
  );
}
