import { Types } from "mongoose";
import type {
  ActivityEvent,
  Reactions,
  SharedWorkout,
  SocialRepositoryPort,
  StoredComment,
} from "@/application/ports/social/social-repository-port";
import { Profile, type ProfileProps } from "@/domain/entities/social/profile";
import type { FollowStatus } from "@/domain/services/social/access";
import { dbConnect } from "./db";
import { Exercise, Workout } from "./models";
import { Block, Comment, Follow, Like, SocialProfile } from "./social-models";

type Doc = Record<string, unknown>;

const isId = (v: string) => Types.ObjectId.isValid(v);
/** Los agregados y $in de aggregate no convierten cadenas solos. */
const oids = (ids: string[]) => ids.map((i) => new Types.ObjectId(i));
const DUPLICATE = 11000;
const isDuplicate = (err: unknown) => (err as { code?: number })?.code === DUPLICATE;

const toProps = (d: Doc): ProfileProps => ({
  user_id: String(d.userId),
  username: d.username as string,
  name: d.name as string,
  bio: (d.bio as string) ?? "",
  is_private: d.isPrivate !== false,
});

const toComment = (d: Doc): StoredComment => ({
  id: String(d._id),
  workout_id: String(d.workoutId),
  owner_id: String(d.ownerId),
  user_id: String(d.userId),
  text: d.text as string,
  at: d.createdAt as Date,
});

/** Nada de notas ni RPE: no salen de la base de datos hacia otra persona. */
const SHARED_FIELDS =
  "userId title date durationSec totalVolume totalSets hiddenFromPeople exercises.exerciseId exercises.name exercises.block exercises.restSec exercises.sets";

const toShared = (d: Doc): SharedWorkout => ({
  id: String(d._id),
  owner_id: String(d.userId),
  title: (d.title as string) ?? "Entrenamiento",
  date: d.date as Date,
  duration_sec: (d.durationSec as number) ?? 0,
  total_volume: (d.totalVolume as number) ?? 0,
  total_sets: (d.totalSets as number) ?? 0,
  hidden: d.hiddenFromPeople === true,
  exercises: ((d.exercises ?? []) as Doc[])
    .map((e) => ({
      exercise_id: String(e.exerciseId),
      name: e.name as string,
      block: (e.block as string) ?? "",
      rest_sec: (e.restSec as number) ?? 90,
      sets: ((e.sets ?? []) as Doc[])
        .filter((s) => s.done)
        .map((s) => ({
          reps: (s.reps as number) ?? 0,
          weight: (s.weight as number) ?? 0,
          warmup: Boolean(s.warmup),
          duration_sec: (s.durationSec as number | null) ?? null,
          distance_km: (s.distanceKm as number | null) ?? null,
        })),
    }))
    .filter((e) => e.sets.length > 0),
});

/** Terminados, con algo hecho, y los «solo yo» únicamente para su dueño. */
const visibleTo = (viewerId: string) => ({
  status: "finalizado",
  totalSets: { $gt: 0 },
  $or: [{ hiddenFromPeople: { $ne: true } }, { userId: viewerId }],
});

export class MongooseSocialRepository implements SocialRepositoryPort {
  async findProfile(userId: string) {
    await dbConnect();
    const d = await SocialProfile.findOne({ userId }).lean();
    return d ? Profile.create(toProps(d as Doc)) : null;
  }

  async findProfileByUsername(username: string) {
    await dbConnect();
    const d = await SocialProfile.findOne({ username }).lean();
    return d ? Profile.create(toProps(d as Doc)) : null;
  }

  async profilesOf(userIds: string[]) {
    await dbConnect();
    const docs = await SocialProfile.find({ userId: { $in: userIds } }).lean();
    return new Map(docs.map((d) => [String(d.userId), toProps(d as Doc)]));
  }

  async saveProfile(profile: Profile) {
    await dbConnect();
    const p = profile.toProps();
    try {
      await SocialProfile.updateOne(
        { userId: p.user_id },
        { $set: { username: p.username, name: p.name, bio: p.bio, isPrivate: p.is_private } },
        { upsert: true },
      );
      return true;
    } catch (err) {
      if (isDuplicate(err)) return false;
      throw err;
    }
  }

  async searchProfiles(viewerId: string, query: string, limit: number) {
    await dbConnect();
    const [mine, others] = await Promise.all([
      Block.find({ userId: viewerId }).distinct("blockedId"),
      Block.find({ blockedId: viewerId }).distinct("userId"),
    ]);
    const text = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const docs = await SocialProfile.find({
      userId: { $nin: [viewerId, ...mine, ...others] },
      ...(query ? { $or: [{ username: text }, { name: text }] } : { isPrivate: false }),
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return docs.map((d) => toProps(d as Doc));
  }

  async leave(userId: string) {
    await dbConnect();
    await Promise.all([
      SocialProfile.deleteOne({ userId }),
      Follow.deleteMany({ $or: [{ followerId: userId }, { followedId: userId }] }),
      Block.deleteMany({ $or: [{ userId }, { blockedId: userId }] }),
      Like.deleteMany({ $or: [{ userId }, { ownerId: userId }] }),
      Comment.deleteMany({ $or: [{ userId }, { ownerId: userId }] }),
    ]);
  }

  /** Lo que la persona ha puesto aquí, para la descarga de sus datos. */
  async exportOf(userId: string) {
    await dbConnect();
    const [profile, follows, likes, comments, blocks] = await Promise.all([
      SocialProfile.findOne({ userId }).select("-__v").lean(),
      Follow.find({ $or: [{ followerId: userId }, { followedId: userId }] }).select("-__v").lean(),
      Like.find({ userId }).select("-__v").lean(),
      Comment.find({ userId }).select("-__v").lean(),
      Block.find({ userId }).select("-__v").lean(),
    ]);
    return { profile, follows, likes, comments, blocks };
  }

  async followStatus(followerId: string, followedId: string) {
    return (await this.followStatuses(followerId, [followedId])).get(followedId) ?? null;
  }

  async followStatuses(followerId: string, followedIds: string[]) {
    await dbConnect();
    const docs = await Follow.find({ followerId, followedId: { $in: followedIds } }).lean();
    return new Map(docs.map((d) => [String(d.followedId), d.status as FollowStatus]));
  }

  async addFollow(followerId: string, followedId: string, status: FollowStatus) {
    await dbConnect();
    try {
      await Follow.updateOne({ followerId, followedId }, { $setOnInsert: { status } }, { upsert: true });
    } catch (err) {
      if (!isDuplicate(err)) throw err; // dos toques a la vez: ya está
    }
  }

  async acceptFollow(followerId: string, followedId: string) {
    await dbConnect();
    const res = await Follow.updateOne({ followerId, followedId, status: "pendiente" }, { $set: { status: "aceptado" } });
    return res.matchedCount > 0;
  }

  async acceptAllFollows(followedId: string) {
    await dbConnect();
    await Follow.updateMany({ followedId, status: "pendiente" }, { $set: { status: "aceptado" } });
  }

  async removeFollow(followerId: string, followedId: string) {
    await dbConnect();
    await Follow.deleteOne({ followerId, followedId });
  }

  async followers(userId: string, status: FollowStatus) {
    await dbConnect();
    const docs = await Follow.find({ followedId: userId, status }).sort({ updatedAt: -1 }).lean();
    return docs.map((d) => String(d.followerId));
  }

  async following(userId: string) {
    await dbConnect();
    const docs = await Follow.find({ followerId: userId, status: "aceptado" }).sort({ updatedAt: -1 }).lean();
    return docs.map((d) => String(d.followedId));
  }

  async isBlocked(a: string, b: string) {
    await dbConnect();
    return Boolean(await Block.exists({ $or: [{ userId: a, blockedId: b }, { userId: b, blockedId: a }] }));
  }

  async block(userId: string, blockedId: string) {
    await dbConnect();
    await Block.updateOne({ userId, blockedId }, {}, { upsert: true });
    const between = [{ userId, ownerId: blockedId }, { userId: blockedId, ownerId: userId }];
    await Promise.all([
      Follow.deleteMany({ $or: [{ followerId: userId, followedId: blockedId }, { followerId: blockedId, followedId: userId }] }),
      Like.deleteMany({ $or: between }),
      Comment.deleteMany({ $or: between }),
    ]);
  }

  async unblock(userId: string, blockedId: string) {
    await dbConnect();
    await Block.deleteOne({ userId, blockedId });
  }

  async blockedBy(userId: string) {
    await dbConnect();
    return (await Block.find({ userId }).lean()).map((d) => String(d.blockedId));
  }

  async findWorkout(workoutId: string) {
    await dbConnect();
    if (!isId(workoutId)) return null;
    const d = await Workout.findOne({ _id: workoutId, status: "finalizado" }).select(SHARED_FIELDS).lean();
    return d ? toShared(d as Doc) : null;
  }

  async listWorkouts(input: { owner_ids: string[]; viewer_id: string; before: Date | null; limit: number }) {
    await dbConnect();
    const docs = await Workout.find({
      userId: { $in: input.owner_ids },
      ...visibleTo(input.viewer_id),
      ...(input.before ? { date: { $lt: input.before } } : {}),
    })
      .select(SHARED_FIELDS)
      .sort({ date: -1 })
      .limit(input.limit)
      .lean();
    return docs.map((d) => toShared(d as Doc));
  }

  async countWorkouts(ownerId: string, viewerId: string) {
    await dbConnect();
    return Workout.countDocuments({ userId: ownerId, ...visibleTo(viewerId) });
  }

  async hideWorkout(workoutId: string, ownerId: string, hidden: boolean) {
    await dbConnect();
    if (!isId(workoutId)) return false;
    const res = await Workout.updateOne({ _id: workoutId, userId: ownerId }, { $set: { hiddenFromPeople: hidden } });
    return res.matchedCount > 0;
  }

  async reactions(workoutIds: string[], viewerId: string) {
    await dbConnect();
    const match = { $match: { workoutId: { $in: oids(workoutIds) } } };
    const count = { $group: { _id: "$workoutId", n: { $sum: 1 } } };
    const [likes, comments, mine] = await Promise.all([
      Like.aggregate<{ _id: unknown; n: number }>([match, count]),
      Comment.aggregate<{ _id: unknown; n: number }>([match, count]),
      Like.find({ userId: viewerId, workoutId: { $in: workoutIds } }).lean(),
    ]);
    const out = new Map<string, Reactions>(workoutIds.map((w) => [w, { likes: 0, liked: false, comments: 0 }]));
    for (const l of likes) out.get(String(l._id))!.likes = l.n;
    for (const c of comments) out.get(String(c._id))!.comments = c.n;
    for (const m of mine) out.get(String(m.workoutId))!.liked = true;
    return out;
  }

  async setLike(workout: { id: string; owner_id: string }, userId: string, liked: boolean) {
    await dbConnect();
    const key = { workoutId: workout.id, userId };
    if (!liked) return void (await Like.deleteOne(key));
    try {
      await Like.updateOne(key, { $setOnInsert: { ownerId: workout.owner_id } }, { upsert: true });
    } catch (err) {
      if (!isDuplicate(err)) throw err;
    }
  }

  async comments(workoutId: string) {
    await dbConnect();
    const docs = await Comment.find({ workoutId }).sort({ createdAt: 1 }).limit(300).lean();
    return docs.map((d) => toComment(d as Doc));
  }

  async findComment(id: string) {
    await dbConnect();
    if (!isId(id)) return null;
    const d = await Comment.findById(id).lean();
    return d ? toComment(d as Doc) : null;
  }

  async addComment(workout: { id: string; owner_id: string }, userId: string, text: string) {
    await dbConnect();
    await Comment.create({ workoutId: workout.id, ownerId: workout.owner_id, userId, text });
  }

  async deleteComment(id: string) {
    await dbConnect();
    await Comment.deleteOne({ _id: id });
  }

  async activity(userId: string, limit: number) {
    await dbConnect();
    const onMine = { ownerId: userId, userId: { $ne: userId } };
    const [likes, comments, follows] = await Promise.all([
      Like.find(onMine).sort({ createdAt: -1 }).limit(limit).lean(),
      Comment.find(onMine).sort({ createdAt: -1 }).limit(limit).lean(),
      Follow.find({ followedId: userId, status: "aceptado" }).sort({ updatedAt: -1 }).limit(limit).lean(),
    ]);
    const events: ActivityEvent[] = [
      ...likes.map((l) => ({ kind: "like" as const, user_id: String(l.userId), workout_id: String(l.workoutId), text: "", at: l.createdAt as Date })),
      ...comments.map((c) => ({ kind: "comment" as const, user_id: String(c.userId), workout_id: String(c.workoutId), text: c.text as string, at: c.createdAt as Date })),
      ...follows.map((f) => ({ kind: "follow" as const, user_id: String(f.followerId), workout_id: null, text: "", at: f.updatedAt as Date })),
    ];
    return events.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
  }

  async unread(userId: string) {
    await dbConnect();
    const me = await SocialProfile.findOne({ userId }).select("activitySeenAt").lean();
    if (!me) return 0;
    const since = { $gt: me.activitySeenAt as Date };
    const onMine = { ownerId: userId, userId: { $ne: userId }, createdAt: since };
    const counts = await Promise.all([
      Like.countDocuments(onMine),
      Comment.countDocuments(onMine),
      Follow.countDocuments({ followedId: userId, status: "aceptado", updatedAt: since }),
      Follow.countDocuments({ followedId: userId, status: "pendiente" }),
    ]);
    return counts.reduce((a, b) => a + b, 0);
  }

  async markActivitySeen(userId: string, at: Date) {
    await dbConnect();
    await SocialProfile.updateOne({ userId }, { $set: { activitySeenAt: at } });
  }

  async exerciseFor(exerciseId: string, userId: string) {
    await dbConnect();
    const ex = await Exercise.findById(exerciseId).lean();
    if (!ex) return null;
    if (!ex.userId || String(ex.userId) === userId) return String(ex._id);

    // Propio de otra persona: se copia la ficha sin sus notas.
    const same = await Exercise.findOne({ userId, name: ex.name }).select("_id").lean();
    if (same) return String(same._id);
    const copy = await Exercise.create({
      userId,
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      secondaryGroups: ex.secondaryGroups,
      equipment: ex.equipment,
      category: ex.category,
      isBodyweight: ex.isBodyweight,
      isCardio: ex.isCardio,
    });
    return String(copy._id);
  }
}
