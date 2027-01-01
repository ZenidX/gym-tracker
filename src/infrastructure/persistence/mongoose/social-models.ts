import { Schema, models, model } from "mongoose";

const id = Schema.Types.ObjectId;

const ProfileSchema = new Schema(
  {
    userId: { type: id, ref: "User", required: true, unique: true },
    username: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    bio: { type: String, default: "" },
    isPrivate: { type: Boolean, default: true },
    activitySeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const FollowSchema = new Schema(
  {
    followerId: { type: id, ref: "User", required: true },
    followedId: { type: id, ref: "User", required: true },
    status: { type: String, enum: ["pendiente", "aceptado"], required: true },
  },
  { timestamps: true },
);
FollowSchema.index({ followerId: 1, followedId: 1 }, { unique: true });
FollowSchema.index({ followedId: 1, status: 1 });

const BlockSchema = new Schema({
  userId: { type: id, ref: "User", required: true },
  blockedId: { type: id, ref: "User", required: true, index: true },
});
BlockSchema.index({ userId: 1, blockedId: 1 }, { unique: true });

/** `ownerId` es de quien es el entreno: permite borrar y avisar sin buscarlo. */
const LikeSchema = new Schema(
  {
    userId: { type: id, ref: "User", required: true },
    workoutId: { type: id, ref: "Workout", required: true },
    ownerId: { type: id, ref: "User", required: true, index: true },
  },
  { timestamps: true },
);
LikeSchema.index({ workoutId: 1, userId: 1 }, { unique: true });

const CommentSchema = new Schema(
  {
    userId: { type: id, ref: "User", required: true, index: true },
    workoutId: { type: id, ref: "Workout", required: true, index: true },
    ownerId: { type: id, ref: "User", required: true, index: true },
    text: { type: String, required: true },
  },
  { timestamps: true },
);

export const SocialProfile = models.SocialProfile || model("SocialProfile", ProfileSchema);
export const Follow = models.Follow || model("Follow", FollowSchema);
export const Block = models.Block || model("Block", BlockSchema);
export const Like = models.Like || model("Like", LikeSchema);
export const Comment = models.Comment || model("Comment", CommentSchema);
