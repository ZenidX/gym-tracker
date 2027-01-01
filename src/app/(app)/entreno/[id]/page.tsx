import Link from "next/link";
import { BackLink } from "@/infrastructure/ui/back-link";
import { Comments } from "@/infrastructure/ui/social/comments";
import { orNotFound, requireProfilePage } from "@/infrastructure/ui/social/page-data";
import { CopyWorkoutButton } from "@/infrastructure/ui/social/workout-actions";
import { WorkoutCard } from "@/infrastructure/ui/social/workout-card";

export const dynamic = "force-dynamic";

export default async function EntrenoCompartidoPage({ params }: { params: Promise<{ id: string }> }) {
  const { uid, social } = await requireProfilePage();
  const { workout, comments } = await orNotFound(social.getWorkout.execute(uid, (await params).id));

  return (
    <div className="max-w-xl space-y-4">
      <BackLink href="/gente" label="Gente" />
      <WorkoutCard workout={workout} full />
      {workout.isOwn ? (
        <Link href={`/historial/${workout.id}`} className="btn-ghost w-full">Ver en mi historial</Link>
      ) : (
        <CopyWorkoutButton id={workout.id} />
      )}
      <Comments workoutId={workout.id} comments={comments} />
    </div>
  );
}
