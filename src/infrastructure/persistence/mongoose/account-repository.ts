import type { AccountRepositoryPort } from "@/application/ports/identity/account-repository-port";
import { dbConnect } from "./db";
import { PushDeviceModel, RestReminderModel } from "./notification-models";
import { MongooseSocialRepository } from "./social-repository";
import { BodyLog, CoachMessage, Exercise, Routine, User, Workout } from "./models";

/** Todo lo que pertenece a una persona. Una colección nueva con userId va aquí. */
const OWNED = { workouts: Workout, routines: Routine, bodyLogs: BodyLog, exercises: Exercise, coachMessages: CoachMessage };

export class MongooseAccountRepository implements AccountRepositoryPort {
  constructor(private readonly social: MongooseSocialRepository) {}

  async passwordHashOf(userId: string) {
    await dbConnect();
    const u = await User.findById(userId).select("passwordHash").lean();
    return u?.passwordHash ?? null;
  }

  async setPassword(userId: string, passwordHash: string, at: Date) {
    await dbConnect();
    // Los tokens llevan la hora en segundos: se redondea para no invalidar el nuevo.
    const sessionsValidFrom = new Date(Math.floor(at.getTime() / 1000) * 1000);
    await User.updateOne({ _id: userId }, { $set: { passwordHash, sessionsValidFrom, resetDigest: null, resetExpiresAt: null } });
    // Como las sesiones: los otros dispositivos dejan de recibir avisos.
    await PushDeviceModel.deleteMany({ userId });
  }

  async saveResetToken(userId: string, resetDigest: string, resetExpiresAt: Date) {
    await dbConnect();
    const res = await User.updateOne({ _id: userId }, { $set: { resetDigest, resetExpiresAt } });
    return res.matchedCount > 0;
  }

  async findByResetToken(resetDigest: string, now: Date) {
    await dbConnect();
    const u = await User.findOne({ resetDigest, resetExpiresAt: { $gt: now } }).select("_id").lean();
    return u ? String(u._id) : null;
  }

  async activateRoutine(userId: string, activeRoutineId: string) {
    await dbConnect();
    await User.updateOne({ _id: userId }, { $set: { activeRoutineId } });
  }

  async isLastAdmin(userId: string) {
    await dbConnect();
    const [me, others] = await Promise.all([
      User.findById(userId).select("role").lean(),
      User.countDocuments({ role: "admin", _id: { $ne: userId } }),
    ]);
    return me?.role === "admin" && others === 0;
  }

  async exportData(userId: string) {
    await dbConnect();
    const account = await User.findById(userId).select("-passwordHash -resetDigest -resetExpiresAt -__v").lean();
    const owned = await Promise.all(
      Object.entries(OWNED).map(async ([key, model]) => [key, await model.find({ userId }).select("-__v").lean()] as const),
    );
    // Las claves del dispositivo no se sacan: con ellas se le pueden mandar avisos.
    const pushDevices = await PushDeviceModel.find({ userId }).select("createdAt -_id").lean();
    return { account, ...Object.fromEntries(owned), pushDevices, social: await this.social.exportOf(userId) };
  }

  async deleteWithData(userId: string) {
    await dbConnect();
    await this.social.leave(userId);
    await Promise.all([...Object.values(OWNED), PushDeviceModel, RestReminderModel].map((model) => model.deleteMany({ userId })));
    return (await User.deleteOne({ _id: userId })).deletedCount > 0;
  }
}
