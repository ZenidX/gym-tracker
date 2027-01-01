import { Schema, model, models } from "mongoose";

const id = Schema.Types.ObjectId;

const PushDeviceSchema = new Schema(
  {
    userId: { type: id, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
  { timestamps: true },
);

const RestReminderSchema = new Schema({
  userId: { type: id, ref: "User", required: true, unique: true },
  workoutId: { type: id, ref: "Workout", required: true },
  next: { type: String, default: "" },
  fireAt: { type: Date, required: true },
});

/** Las claves con las que la app se identifica ante los navegadores. Un solo documento. */
const PushKeysSchema = new Schema({
  _id: { type: String, required: true },
  publicKey: { type: String, required: true },
  privateKey: { type: String, required: true },
});

export const PushDeviceModel = models.PushDevice || model("PushDevice", PushDeviceSchema);
export const RestReminderModel = models.RestReminder || model("RestReminder", RestReminderSchema);
export const PushKeys = models.PushKeys || model("PushKeys", PushKeysSchema);
