import { notFound, redirect } from "next/navigation";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, Routine, Workout } from "@/infrastructure/persistence/mongoose/models";
import { imagesForSlug } from "@/infrastructure/catalog/exercise-media";
import { WorkoutSession, type SessionExercise } from "@/infrastructure/ui/workout-session";

export const dynamic = "force-dynamic";

export default async function SesionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUserPage();
  const { id } = await params;
  await dbConnect();

  const w = await Workout.findOne({ _id: id, userId: user._id }).lean();
  if (!w) notFound();
  if (w.status === "finalizado") redirect(`/historial/${id}`);

  // Foto de cada ejercicio: el workout guarda solo el id, así que el slug (y con
  // él la ruta de la imagen) sale del catálogo.
  const ids = ((w.exercises ?? []) as { exerciseId: unknown }[]).map((e) => e.exerciseId);
  const catalog = await Exercise.find({ _id: { $in: ids } })
    .select("slug isBodyweight")
    .lean();
  const imageById = new Map(
    catalog.map((c) => [String(c._id), c.slug ? (imagesForSlug(c.slug)[0] ?? null) : null]),
  );

  // El calentamiento se lee de la rutina: es una guía, no algo que se registre.
  const routine = w.routineId
    ? await Routine.findOne({ _id: w.routineId, userId: user._id }).select("days.name days.warmup").lean()
    : null;
  const day = ((routine?.days ?? []) as unknown as { name: string; warmup?: { text: string; url: string }[] }[]).find(
    (d) => d.name === w.dayName,
  );

  const bodyweight = new Set(catalog.filter((c) => c.isBodyweight).map((c) => String(c._id)));

  const initial = {
    id: String(w._id),
    title: w.title as string,
    notes: (w.notes as string) ?? "",
    warmup: (day?.warmup ?? []).map((s) => ({ text: s.text, url: s.url ?? "" })),
    startedAt: (w.startedAt as Date).toISOString(),
    exercises: ((w.exercises ?? []) as unknown[]).map((raw) => {
      const e = raw as Record<string, unknown>;
      return {
        exerciseId: String(e.exerciseId),
        name: e.name as string,
        isBodyweight: bodyweight.has(String(e.exerciseId)),
        image: imageById.get(String(e.exerciseId)) ?? null,
        muscleGroup: (e.muscleGroup as string) ?? "otro",
        restSec: (e.restSec as number) ?? 90,
        notes: (e.notes as string) ?? "",
        suggestion: (e.suggestion as string) ?? "",
        block: (e.block as string) ?? "",
        sets: ((e.sets ?? []) as Record<string, unknown>[]).map((s) => ({
          reps: (s.reps as number) ?? 0,
          weight: (s.weight as number) ?? 0,
          rpe: (s.rpe as number | null) ?? null,
          done: Boolean(s.done),
          warmup: Boolean(s.warmup),
        })),
      } satisfies SessionExercise;
    }),
  };

  return <WorkoutSession initial={initial} />;
}
