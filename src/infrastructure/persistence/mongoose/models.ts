import mongoose, { Schema, InferSchemaType, models, model } from "mongoose";

/* ------------------------------------------------------------------ */
/* User                                                                */
/* ------------------------------------------------------------------ */

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    unit: { type: String, enum: ["kg", "lb"], default: "kg" },
    heightCm: { type: Number, default: null },
    birthDate: { type: Date, default: null },
    activeRoutineId: { type: Schema.Types.ObjectId, ref: "Routine", default: null },
    /** Las sesiones abiertas antes de esta hora ya no valen (cambio de contraseña). */
    sessionsValidFrom: { type: Date, default: null },
    resetDigest: { type: String, default: null },
    resetExpiresAt: { type: Date, default: null },
    privacyAcceptedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

/* ------------------------------------------------------------------ */
/* Exercise — catálogo global (userId = null) + personalizados          */
/* ------------------------------------------------------------------ */

export const MUSCLE_GROUPS = [
  "pecho",
  "espalda",
  "lumbar",
  "trapecio",
  "cuello",
  "hombro",
  "biceps",
  "triceps",
  "antebrazo",
  "core",
  "cuadriceps",
  "femoral",
  "gluteo",
  "aductores",
  "gemelo",
  "cardio",
  "cuerpo completo",
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const EQUIPMENT = [
  "barra",
  "mancuerna",
  "maquina",
  "polea",
  "peso corporal",
  "kettlebell",
  "banda",
  "balon medicinal",
  "fitball",
  "foam roller",
  "cardio",
  "otro",
] as const;

/** Categorías del dataset: sirven para filtrar fuerza vs movilidad vs cardio. */
export const CATEGORIES = [
  "fuerza",
  "powerlifting",
  "halterofilia",
  "strongman",
  "pliometria",
  "estiramiento",
  "cardio",
  "otro",
] as const;

const ExerciseSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    /** id en free-exercise-db; null en los ejercicios propios del usuario. */
    slug: { type: String, default: null, index: true },
    name: { type: String, required: true, trim: true },
    /** Nombres alternativos (en español) para poder buscar el catálogo inglés. */
    aliases: { type: [String], default: [] },
    muscleGroup: { type: String, enum: MUSCLE_GROUPS, required: true },
    secondaryGroups: [{ type: String, enum: MUSCLE_GROUPS }],
    equipment: { type: String, enum: EQUIPMENT, default: "otro" },
    category: { type: String, enum: CATEGORIES, default: "otro" },
    level: { type: String, enum: ["principiante", "intermedio", "avanzado", null], default: null },
    force: { type: String, enum: ["empuje", "traccion", "isometrico", null], default: null },
    mechanic: { type: String, enum: ["compuesto", "aislamiento", null], default: null },
    /** Pasos originales del dataset (en inglés). */
    instructions: { type: [String], default: [] },
    isBodyweight: { type: Boolean, default: false },
    isCardio: { type: Boolean, default: false },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);

ExerciseSchema.index({ userId: 1, name: 1 });

/* ------------------------------------------------------------------ */
/* Routine — plan con días                                             */
/* ------------------------------------------------------------------ */

const RoutineExerciseSchema = new Schema(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: "Exercise", required: true },
    name: { type: String, required: true },
    targetSets: { type: Number, default: 3 },
    targetRepsMin: { type: Number, default: 8 },
    targetRepsMax: { type: Number, default: 12 },
    targetWeight: { type: Number, default: null },
    restSec: { type: Number, default: 90 },
    notes: { type: String, default: "" },
    /** Ejercicios seguidos con el mismo bloque se hacen en circuito. */
    block: { type: String, default: "" },
  },
  { _id: false },
);

const WarmupStepSchema = new Schema(
  { text: { type: String, required: true }, url: { type: String, default: "" } },
  { _id: false },
);

const RoutineDaySchema = new Schema(
  {
    name: { type: String, required: true },
    exercises: { type: [RoutineExerciseSchema], default: [] },
    warmup: { type: [WarmupStepSchema], default: [] },
  },
  { _id: true },
);

const RoutineSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    daysPerWeek: { type: Number, default: 3 },
    days: { type: [RoutineDaySchema], default: [] },
    archived: { type: Boolean, default: false },
    includesRunning: { type: Boolean, default: false },
  },
  { timestamps: true },
);

/* ------------------------------------------------------------------ */
/* Workout — sesión registrada                                         */
/* ------------------------------------------------------------------ */

const SetSchema = new Schema(
  {
    reps: { type: Number, default: 0 },
    weight: { type: Number, default: 0 },
    rpe: { type: Number, default: null },
    durationSec: { type: Number, default: null },
    distanceKm: { type: Number, default: null },
    done: { type: Boolean, default: false },
    warmup: { type: Boolean, default: false },
  },
  { _id: false },
);

const WorkoutExerciseSchema = new Schema(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: "Exercise", required: true },
    name: { type: String, required: true },
    muscleGroup: { type: String, default: "otro" },
    restSec: { type: Number, default: 90 },
    notes: { type: String, default: "" },
    /** Texto de la progresión sugerida al precargar la sesión. */
    suggestion: { type: String, default: "" },
    block: { type: String, default: "" },
    sets: { type: [SetSchema], default: [] },
  },
  { _id: false },
);

const WorkoutSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    routineId: { type: Schema.Types.ObjectId, ref: "Routine", default: null },
    dayName: { type: String, default: "" },
    title: { type: String, default: "Entrenamiento" },
    date: { type: Date, default: Date.now, index: true },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: null },
    durationSec: { type: Number, default: 0 },
    status: { type: String, enum: ["activo", "finalizado"], default: "activo", index: true },
    notes: { type: String, default: "" },
    exercises: { type: [WorkoutExerciseSchema], default: [] },
    totalVolume: { type: Number, default: 0 },
    totalSets: { type: Number, default: 0 },
    /** «Solo yo»: no lo ve nadie en la parte social. Lo gestiona social-repository. */
    hiddenFromPeople: { type: Boolean, default: false },
  },
  { timestamps: true },
);

WorkoutSchema.index({ userId: 1, date: -1 });

/* ------------------------------------------------------------------ */
/* BodyLog — peso y medidas                                            */
/* ------------------------------------------------------------------ */

const BodyLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: Date, required: true },
    weightKg: { type: Number, default: null },
    bodyFatPct: { type: Number, default: null },
    chestCm: { type: Number, default: null },
    waistCm: { type: Number, default: null },
    hipCm: { type: Number, default: null },
    armCm: { type: Number, default: null },
    thighCm: { type: Number, default: null },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);

BodyLogSchema.index({ userId: 1, date: -1 });

/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Entrenador — cola de mensajes que consume el worker del host        */
/* ------------------------------------------------------------------ */

const CoachMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    texto: { type: String, required: true },
    respuesta: { type: String, default: "" },
    estado: {
      type: String,
      enum: ["solicitado", "asignado", "corriendo", "ok", "error"],
      default: "solicitado",
      index: true,
    },
    creado_at: { type: Date, default: Date.now },
    respondido_at: { type: Date, default: null },
  },
  { collection: "coach_mensajes" },
);

CoachMessageSchema.index({ userId: 1, creado_at: 1 });

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: mongoose.Types.ObjectId };
export type ExerciseDoc = InferSchemaType<typeof ExerciseSchema> & { _id: mongoose.Types.ObjectId };
export type RoutineDoc = InferSchemaType<typeof RoutineSchema> & { _id: mongoose.Types.ObjectId };
export type WorkoutDoc = InferSchemaType<typeof WorkoutSchema> & { _id: mongoose.Types.ObjectId };
export type BodyLogDoc = InferSchemaType<typeof BodyLogSchema> & { _id: mongoose.Types.ObjectId };

export const User = models.User || model("User", UserSchema);
export const Exercise = models.Exercise || model("Exercise", ExerciseSchema);
export const Routine = models.Routine || model("Routine", RoutineSchema);
export const Workout = models.Workout || model("Workout", WorkoutSchema);
export const BodyLog = models.BodyLog || model("BodyLog", BodyLogSchema);
export const CoachMessage = models.CoachMessage || model("CoachMessage", CoachMessageSchema);
