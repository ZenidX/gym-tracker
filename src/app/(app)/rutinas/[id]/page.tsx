import Link from "next/link";
import { BackLink } from "@/infrastructure/ui/back-link";
import { notFound } from "next/navigation";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Routine } from "@/infrastructure/persistence/mongoose/models";
import { RoutineActions } from "@/infrastructure/ui/routine-actions";
import { RoutineEditor, type RoutineDay } from "@/infrastructure/ui/routine-editor";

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
    includesRunning: Boolean(r.includesRunning),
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
          block: (e.block as string) ?? "",
        })),
        warmup: ((d.warmup ?? []) as Record<string, unknown>[]).map((s) => ({
          text: s.text as string,
          url: (s.url as string) ?? "",
        })),
      } satisfies RoutineDay;
    }),
  };

  return (
    <div className="space-y-4">
      <BackLink href="/rutinas" label="Mi plan" />
      <RoutineEditor initial={initial} />
      <RoutineActions id={initial.id} active={String(user.activeRoutineId) === initial.id} />
    </div>
  );
}
