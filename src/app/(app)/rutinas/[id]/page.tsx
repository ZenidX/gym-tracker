import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { requireUserPage } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Routine } from "@/lib/models";
import { RoutineEditor, type RoutineDay } from "@/components/routine-editor";

export const dynamic = "force-dynamic";

export default async function RutinaPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUserPage();
  const { id } = await params;
  await dbConnect();

  const r = await Routine.findOne({ _id: id, userId: user._id }).lean();
  if (!r) notFound();

  const initial = {
    id: String(r._id),
    name: r.name as string,
    description: (r.description as string) ?? "",
    days: ((r.days ?? []) as unknown[]).map((raw) => {
      const d = raw as Record<string, unknown>;
      return {
        id: d._id ? String(d._id) : undefined,
        name: d.name as string,
        exercises: ((d.exercises ?? []) as Record<string, unknown>[]).map((e) => ({
          exerciseId: String(e.exerciseId),
          name: e.name as string,
          targetSets: (e.targetSets as number) ?? 3,
          targetRepsMin: (e.targetRepsMin as number) ?? 8,
          targetRepsMax: (e.targetRepsMax as number) ?? 12,
          targetWeight: (e.targetWeight as number | null) ?? null,
          restSec: (e.restSec as number) ?? 90,
          notes: (e.notes as string) ?? "",
        })),
      } satisfies RoutineDay;
    }),
  };

  return (
    <div className="space-y-4">
      <BackLink href="/rutinas" label="Rutinas" />
      <RoutineEditor initial={initial} />
    </div>
  );
}
