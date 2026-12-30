import { z } from "zod";
import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, MUSCLE_GROUPS, EQUIPMENT } from "@/infrastructure/persistence/mongoose/models";
import { ensureCatalog } from "@/infrastructure/catalog/catalog-seed";
import { imagesFor, imagesForSlug } from "@/infrastructure/catalog/exercise-media";
import { handler, ok, fail } from "@/infrastructure/http/api";

export const GET = handler(async (req: Request) => {
  const user = await requireUser();
  await ensureCatalog();

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const group = url.searchParams.get("group");
  const category = url.searchParams.get("category");
  const equipment = url.searchParams.get("equipment");
  const secondary = url.searchParams.get("secondary") === "1";

  const filter: Record<string, unknown> = { $and: [{ $or: [{ userId: null }, { userId: user._id }] }] };
  const and = filter.$and as Record<string, unknown>[];

  if (group) {
    // Con secundarios, un ejercicio entra si el grupo es primario O de apoyo:
    // "espalda" pasa a incluir remos donde el dorsal es secundario.
    and.push(secondary ? { $or: [{ muscleGroup: group }, { secondaryGroups: group }] } : { muscleGroup: group });
  }
  if (category) and.push({ category });
  if (equipment) and.push({ equipment });
  if (q) {
    // Buscar también por alias: el catálogo está en inglés y "sentadilla" tiene
    // que encontrar "Barbell Squat".
    const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    and.push({ $or: [{ name: rx }, { aliases: rx }] });
  }

  // El catálogo son 873 entradas: la fuerza va primero porque es lo que se busca
  // durante una sesión, y los estiramientos/pliometría quedan detrás.
  const list = await Exercise.find(filter).sort({ name: 1 }).limit(1200).lean();
  return ok(
    list.map((e) => ({
      id: String(e._id),
      name: e.name,
      muscleGroup: e.muscleGroup,
      secondaryGroups: e.secondaryGroups ?? [],
      equipment: e.equipment,
      category: e.category ?? "otro",
      level: e.level ?? null,
      mechanic: e.mechanic ?? null,
      isBodyweight: e.isBodyweight,
      isCardio: e.isCardio,
      custom: Boolean(e.userId),
      image: e.slug ? imagesForSlug(e.slug)[0] : (imagesFor(e.name)[0] ?? null),
    })),
  );
});

const Body = z.object({
  name: z.string().min(2).max(80),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  equipment: z.enum(EQUIPMENT).default("otro"),
  isBodyweight: z.boolean().default(false),
  isCardio: z.boolean().default(false),
});

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();
  const dup = await Exercise.findOne({
    name: new RegExp(`^${parsed.data.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
    $or: [{ userId: null }, { userId: user._id }],
  }).lean();
  if (dup) return fail("Ya existe un ejercicio con ese nombre", 409);

  const ex = await Exercise.create({ ...parsed.data, userId: user._id });
  return ok({ id: String(ex._id), name: ex.name, muscleGroup: ex.muscleGroup, custom: true }, 201);
});
