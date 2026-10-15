import { requireUserPage } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Exercise } from "@/lib/models";
import { ensureCatalog } from "@/lib/catalog-seed";
import { imagesFor, imagesForSlug } from "@/lib/exercise-media";
import { ExerciseGallery } from "@/components/exercise-gallery";

export const dynamic = "force-dynamic";

export default async function EjerciciosPage() {
  const user = await requireUserPage();
  await dbConnect();
  await ensureCatalog();

  const list = await Exercise.find({ $or: [{ userId: null }, { userId: user._id }] })
    .select("name aliases muscleGroup equipment category level slug userId")
    .sort({ name: 1 })
    .lean();

  return (
    <ExerciseGallery
      exercises={list.map((e) => ({
        id: String(e._id),
        name: e.name,
        aliases: e.aliases ?? [],
        muscleGroup: e.muscleGroup,
        equipment: e.equipment,
        category: e.category ?? "otro",
        level: e.level ?? null,
        custom: Boolean(e.userId),
        image: e.slug ? imagesForSlug(e.slug)[0] : (imagesFor(e.name)[0] ?? null),
      }))}
    />
  );
}
