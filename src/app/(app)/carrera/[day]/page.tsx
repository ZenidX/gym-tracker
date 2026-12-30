import { notFound } from "next/navigation";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { RunCoach } from "@/infrastructure/ui/run-coach";
import { RUN_PLAN } from "@/domain/value_objects/training/run-plan";

export const dynamic = "force-dynamic";

export default async function CarreraDiaPage({ params }: { params: Promise<{ day: string }> }) {
  await requireUserPage();
  const { day } = await params;
  const plan = RUN_PLAN.find((d) => String(d.day) === day);
  if (!plan) notFound();

  return <RunCoach plan={plan} />;
}
