import type {
  PushDevice,
  PushDeviceRepositoryPort,
  RestReminder,
  RestReminderRepositoryPort,
} from "@/application/ports/notifications/notification-ports";
import { dbConnect } from "./db";
import { PushDeviceModel, RestReminderModel } from "./notification-models";

const MAX_DEVICES = 10;

export class MongoosePushDeviceRepository implements PushDeviceRepositoryPort {
  async save(userId: string, { endpoint, p256dh, auth }: PushDevice) {
    await dbConnect();
    await PushDeviceModel.updateOne({ endpoint }, { $set: { userId, p256dh, auth } }, { upsert: true });
    const old = await PushDeviceModel.find({ userId }).sort({ updatedAt: -1 }).skip(MAX_DEVICES).select("_id").lean();
    if (old.length > 0) await PushDeviceModel.deleteMany({ _id: { $in: old.map((d) => d._id) } });
  }

  async listOf(userId: string) {
    await dbConnect();
    const list = await PushDeviceModel.find({ userId }).lean();
    return list.map((d) => ({ endpoint: d.endpoint as string, p256dh: d.p256dh as string, auth: d.auth as string }));
  }

  async remove(endpoint: string) {
    await dbConnect();
    await PushDeviceModel.deleteOne({ endpoint });
  }

  async removeOf(userId: string, endpoint: string) {
    await dbConnect();
    await PushDeviceModel.deleteOne({ userId, endpoint });
  }
}

const toRest = (d: Record<string, unknown>): RestReminder => ({
  user_id: String(d.userId),
  workout_id: String(d.workoutId),
  next: (d.next as string) ?? "",
  fire_at: d.fireAt as Date,
});

export class MongooseRestReminderRepository implements RestReminderRepositoryPort {
  async save(r: RestReminder) {
    await dbConnect();
    await RestReminderModel.updateOne(
      { userId: r.user_id },
      { $set: { workoutId: r.workout_id, next: r.next, fireAt: r.fire_at } },
      { upsert: true },
    );
  }

  async cancel(userId: string) {
    await dbConnect();
    await RestReminderModel.deleteOne({ userId });
  }

  async take(userId: string, fireAt: Date) {
    await dbConnect();
    const d = await RestReminderModel.findOneAndDelete({ userId, fireAt }).lean();
    return d ? toRest(d as Record<string, unknown>) : null;
  }

  async pending() {
    await dbConnect();
    return (await RestReminderModel.find().lean()).map((d) => toRest(d as Record<string, unknown>));
  }
}
