import { z } from "zod";
import { requireUser } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { BodyLog } from "@/infrastructure/persistence/mongoose/models";
import { handler, ok, fail } from "@/infrastructure/http/api";

export const GET = handler(async (req: Request) => {
  const user = await requireUser();
  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 180), 500);

  await dbConnect();
  const list = await BodyLog.find({ userId: user._id }).sort({ date: -1 }).limit(limit).lean();
  return ok(
    list.map((b) => ({
      id: String(b._id),
      date: b.date,
      weightKg: b.weightKg,
      bodyFatPct: b.bodyFatPct,
      chestCm: b.chestCm,
      waistCm: b.waistCm,
      hipCm: b.hipCm,
      armCm: b.armCm,
      thighCm: b.thighCm,
      notes: b.notes,
    })),
  );
});

const num = z.number().min(0).max(500).nullable().optional();

const Body = z.object({
  date: z.string(),
  weightKg: num,
  bodyFatPct: z.number().min(0).max(70).nullable().optional(),
  chestCm: num,
  waistCm: num,
  hipCm: num,
  armCm: num,
  thighCm: num,
  notes: z.string().max(500).default(""),
});

/** Un registro por día: si ya existe el del día, se actualiza. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return fail(parsed.error.issues[0].message, 422);

  await dbConnect();
  const date = new Date(parsed.data.date);
  date.setHours(12, 0, 0, 0);

  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const doc = await BodyLog.findOneAndUpdate(
    { userId: user._id, date: { $gte: dayStart, $lte: dayEnd } },
    { $set: { ...parsed.data, date, userId: user._id } },
    { new: true, upsert: true },
  );

  return ok({ id: String(doc._id) }, 201);
});
