/**
 * Genera el dossier de entrenamiento de UN usuario en markdown.
 *
 * Es lo único que ve el agente: se construye aquí, filtrado por userId, para que
 * un run no pueda alcanzar los datos de otra cuenta.
 *
 *   node dossier.mjs <userId> > dossier.md
 */
import { MongoClient, ObjectId } from "mongodb";

const [, , userIdArg] = process.argv;
if (!userIdArg) {
  console.error("uso: node dossier.mjs <userId>");
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("falta MONGODB_URI");
  process.exit(1);
}

const client = new MongoClient(uri);
await client.connect();
const db = client.db();
const userId = new ObjectId(userIdArg);

const out = [];
const p = (s = "") => out.push(s);

const fmt = (d) =>
  new Date(d).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });

const startOfWeek = (d) => {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
};

/* ---------------------------------------------------------------- */

const user = await db.collection("users").findOne({ _id: userId });
if (!user) {
  console.error("usuario no encontrado");
  process.exit(1);
}

const since = new Date();
since.setDate(since.getDate() - 84); // 12 semanas

const workouts = await db
  .collection("workouts")
  .find({ userId, status: "finalizado", date: { $gte: since } })
  .sort({ date: -1 })
  .toArray();

const allTime = await db.collection("workouts").countDocuments({ userId, status: "finalizado" });

p(`# Dossier de entrenamiento — ${user.name}`);
p();
p(`- Fecha de hoy: ${fmt(new Date())}`);
p(`- Altura: ${user.heightCm ? `${user.heightCm} cm` : "no registrada"}`);
p(`- Sesiones registradas en total: ${allTime} (últimas 12 semanas: ${workouts.length})`);
p();

/* --- Rutina activa ------------------------------------------------ */

p("## Rutina activa");
p();
if (user.activeRoutineId) {
  const routine = await db.collection("routines").findOne({ _id: user.activeRoutineId, userId });
  if (routine) {
    p(`**${routine.name}** — ${(routine.days ?? []).length} días`);
    if (routine.description) p(`> ${routine.description}`);
    p();
    for (const day of routine.days ?? []) {
      p(`### ${day.name}`);
      for (const e of day.exercises ?? []) {
        p(
          `- ${e.name}: ${e.targetSets}×${e.targetRepsMin}-${e.targetRepsMax}` +
            (e.targetWeight ? ` @ ${e.targetWeight} kg` : "") +
            ` · descanso ${e.restSec}s`,
        );
      }
      p();
    }
  }
} else {
  p("_Sin rutina activa._");
  p();
}

/* --- Adherencia y volumen por semana ------------------------------ */

p("## Últimas 12 semanas");
p();
const weeks = new Map();
for (const w of workouts) {
  const key = startOfWeek(w.date).toISOString().slice(0, 10);
  const cur = weeks.get(key) ?? { sesiones: 0, volumen: 0, series: 0 };
  cur.sesiones += 1;
  cur.volumen += w.totalVolume ?? 0;
  cur.series += w.totalSets ?? 0;
  weeks.set(key, cur);
}

p("| Semana (lunes) | Sesiones | Series | Volumen (kg) |");
p("|---|---|---|---|");
for (const [week, v] of [...weeks.entries()].sort().reverse()) {
  p(`| ${week} | ${v.sesiones} | ${v.series} | ${Math.round(v.volumen)} |`);
}
p();

/* --- Series por grupo muscular (28 días) -------------------------- */

const last28 = new Date();
last28.setDate(last28.getDate() - 28);
const muscles = new Map();
for (const w of workouts) {
  if (new Date(w.date) < last28) continue;
  for (const e of w.exercises ?? []) {
    const done = (e.sets ?? []).filter((s) => s.done && !s.warmup).length;
    if (done > 0) muscles.set(e.muscleGroup || "otro", (muscles.get(e.muscleGroup || "otro") ?? 0) + done);
  }
}

p("## Series efectivas por grupo muscular (últimos 28 días)");
p();
if (muscles.size === 0) p("_Sin datos._");
else
  for (const [g, n] of [...muscles.entries()].sort((a, b) => b[1] - a[1])) {
    p(`- ${g}: ${n} series (${(n / 4).toFixed(1)}/semana)`);
  }
p();

/* --- Detalle por ejercicio ---------------------------------------- */

const byExercise = new Map();
for (const w of workouts) {
  for (const e of w.exercises ?? []) {
    const done = (e.sets ?? []).filter((s) => s.done && !s.warmup);
    if (done.length === 0) continue;
    const key = e.name;
    if (!byExercise.has(key)) byExercise.set(key, []);
    byExercise.get(key).push({
      date: w.date,
      sets: done.map((s) => `${s.weight}kg×${s.reps}${s.rpe ? `@${s.rpe}` : ""}`).join(", "),
      top: Math.max(...done.map((s) => s.weight)),
      e1rm: Math.max(...done.map((s) => (s.reps === 1 ? s.weight : s.weight * (1 + s.reps / 30)))),
    });
  }
}

p("## Histórico por ejercicio (hasta 6 sesiones recientes de cada uno)");
p();
const sorted = [...byExercise.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 20);
for (const [name, sessions] of sorted) {
  const best = Math.max(...sessions.map((s) => s.e1rm));
  p(`### ${name}`);
  p(`1RM estimado máximo en el periodo: ${best.toFixed(1)} kg · ${sessions.length} sesiones`);
  for (const s of sessions.slice(0, 6)) {
    p(`- ${fmt(s.date)}: ${s.sets}`);
  }
  p();
}

/* --- Peso corporal ------------------------------------------------ */

const body = await db
  .collection("bodylogs")
  .find({ userId, weightKg: { $ne: null } })
  .sort({ date: -1 })
  .limit(20)
  .toArray();

p("## Peso corporal");
p();
if (body.length === 0) p("_Sin registros._");
else for (const b of body) p(`- ${fmt(b.date)}: ${b.weightKg} kg${b.bodyFatPct ? ` · ${b.bodyFatPct}% graso` : ""}`);
p();

console.log(out.join("\n"));
await client.close();
