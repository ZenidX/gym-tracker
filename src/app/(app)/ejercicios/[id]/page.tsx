import Image from "next/image";
import Link from "next/link";
import { BackLink } from "@/infrastructure/ui/back-link";
import { notFound } from "next/navigation";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, Workout } from "@/infrastructure/persistence/mongoose/models";
import { cuesForSlug, imagesFor, imagesForSlug, mediaFor } from "@/infrastructure/catalog/exercise-media";
import { bestE1RM, setsVolume } from "@/domain/services/training/set-metrics";
import { formatDate, round } from "@/infrastructure/ui/format";

export const dynamic = "force-dynamic";

type SetRow = { reps: number; weight: number; done: boolean; warmup: boolean };

export default async function FichaEjercicioPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUserPage();
  const { id } = await params;
  await dbConnect();

  const ex = await Exercise.findOne({ _id: id, $or: [{ userId: null }, { userId: user._id }] }).lean();
  if (!ex) notFound();

  const images = ex.slug ? imagesForSlug(ex.slug) : imagesFor(ex.name);
  // Puntos clave propios: solo existen para los básicos que redacté a mano.
  const cues = ex.slug ? cuesForSlug(ex.slug) : (mediaFor(ex.name)?.cues ?? []);
  const instructions: string[] = ex.instructions ?? [];

  const workouts = await Workout.find({
    userId: user._id,
    status: "finalizado",
    "exercises.exerciseId": id,
  })
    .sort({ date: -1 })
    .limit(8)
    .lean();

  const history = workouts.flatMap((w) => {
    const hit = (w.exercises ?? []).find(
      (e: { exerciseId: unknown }) => String(e.exerciseId) === id,
    ) as { sets: SetRow[] } | undefined;
    if (!hit) return [];
    const done = (hit.sets ?? []).filter((s) => s.done && !s.warmup);
    if (done.length === 0) return [];
    const top = done.reduce((m, s) => (s.weight > m.weight ? s : m), done[0]);
    return [
      {
        id: String(w._id),
        date: w.date as Date,
        sets: done.length,
        volume: Math.round(setsVolume(done)),
        top: `${top.weight} kg × ${top.reps}`,
        e1rm: round(bestE1RM(done)),
      },
    ];
  });

  return (
    <div className="space-y-5">
      <BackLink href="/ejercicios" label="Ejercicios" />

      <div>
        <h1 className="text-2xl font-bold tracking-tight">{ex.name}</h1>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <span className="chip capitalize">{ex.muscleGroup}</span>
          <span className="chip capitalize">{ex.equipment}</span>
          {ex.category && ex.category !== "otro" && <span className="chip capitalize">{ex.category}</span>}
          {ex.level && <span className="chip capitalize">{ex.level}</span>}
          {ex.mechanic && <span className="chip capitalize">{ex.mechanic}</span>}
          {(ex.secondaryGroups ?? []).map((g: string) => (
            <span key={g} className="chip capitalize opacity-70">
              {g}
            </span>
          ))}
        </div>
      </div>

      {images.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {images.map((src, i) => (
            <figure key={src} className="overflow-hidden rounded-2xl border border-ink-700/70 bg-ink-850">
              <div className="relative aspect-square">
                <Image
                  src={src}
                  alt={`${ex.name} — ${i === 0 ? "posición inicial" : "posición final"}`}
                  fill
                  sizes="(max-width: 640px) 50vw, 320px"
                  className="object-cover"
                  priority={i === 0}
                />
              </div>
              <figcaption className="px-3 py-2 text-xs text-ink-400">
                {i === 0 ? "Inicio" : "Final"}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="card text-sm text-ink-400">
          Este ejercicio no tiene ilustración en el catálogo público.
        </p>
      )}

      {cues.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-semibold">Puntos clave</h2>
          <ul className="space-y-1.5">
            {cues.map((c) => (
              <li key={c} className="flex gap-2 text-sm text-ink-300">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-accent" />
                {c}
              </li>
            ))}
          </ul>
        </section>
      )}

      {instructions.length > 0 && (
        <section className="card">
          <h2 className="font-semibold">Ejecución</h2>
          <p className="mb-2 text-xs text-ink-400">Pasos originales del catálogo, en inglés.</p>
          <ol className="space-y-1.5">
            {instructions.map((step, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-300">
                <span className="shrink-0 text-ink-400">{i + 1}.</span>
                {step}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">Tu histórico</h2>
        {history.length === 0 ? (
          <p className="card text-sm text-ink-400">Todavía no lo has registrado.</p>
        ) : (
          <ul className="space-y-2">
            {history.map((h) => (
              <li key={h.id}>
                <Link
                  href={`/historial/${h.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-ink-700/70 bg-ink-850 px-4 py-3 hover:border-ink-600"
                >
                  <div>
                    <div className="text-sm font-medium">{formatDate(h.date)}</div>
                    <div className="text-xs text-ink-400">
                      {h.sets} series · {h.volume} kg
                    </div>
                  </div>
                  <div className="text-right text-xs text-ink-400">
                    <div className="text-sm font-semibold text-ink-100">{h.top}</div>
                    <div>1RM est. {h.e1rm} kg</div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-ink-400">
        Ilustraciones de{" "}
        <a
          href="https://github.com/yuhonas/free-exercise-db"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-ink-100"
        >
          free-exercise-db
        </a>{" "}
        (dominio público).
      </p>
    </div>
  );
}
