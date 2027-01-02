import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExerciseRepositoryPort } from "@/application/ports/catalog/exercise-repository-port";
import type { RoutineRepositoryPort } from "@/application/ports/training/routine-repository-port";
import type { WorkoutRepositoryPort } from "@/application/ports/training/workout-repository-port";
import type { RestReminder } from "@/application/ports/notifications/notification-ports";
import { RestReminderUseCase } from "@/application/use_cases/notifications/rest-reminder";
import { SessionPlanner } from "@/application/services/session-planner";
import { AlignHistoryUseCase } from "@/application/use_cases/training/align-history";
import { GetTodayUseCase } from "@/application/use_cases/training/get-today";
import { LogRunUseCase } from "@/application/use_cases/training/log-run";
import { CreateRoutineUseCase } from "@/application/use_cases/training/save-routine";
import { StartWorkoutUseCase } from "@/application/use_cases/training/start-workout";
import { UpdateWorkoutUseCase } from "@/application/use_cases/training/update-workout";
import { Workout } from "@/domain/entities/training/workout";
import { Profile } from "@/domain/entities/social/profile";
import type { Routine } from "@/domain/entities/training/routine";
import { ProgressionService } from "@/domain/services/training/progression-service";
import { nextInCycle } from "@/domain/services/training/plan-cycle-service";
import { leaveCircuit, nextPending, sessionOrder } from "@/domain/services/training/session-order";
import { startOfWeek } from "@/domain/services/shared/week";
import { buildRoutine } from "../scripts/build-preparation-routine.mjs";
import names from "@/domain/services/catalog/exercise-names.json";

const USER = "0".repeat(24);
let seq = 1;
const oid = () => (seq++).toString(16).padStart(24, "0");
const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

const IDS = Object.fromEntries(Object.keys(names).map((n) => [n, oid()]));
const BENCH = IDS["Barbell Bench Press - Medium Grip"];

async function world() {
  const workouts = new Map<string, Workout>();
  const routines = new Map<string, Routine>();
  const copy = (w: Workout) => Workout.reconstitute(w.toProps());

  const workoutRepo: WorkoutRepositoryPort = {
    nextId: oid,
    findById: async (id) => (workouts.has(id) ? copy(workouts.get(id)!) : null),
    findActive: async () => [...workouts.values()].find((w) => w.isActive) ?? null,
    list: async (_u, f = {}) =>
      [...workouts.values()]
        .filter((w) => !f.status || w.status === f.status)
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, f.limit ?? 30)
        .map(copy),
    findRecentWithExercises: async (_u, ids, limit) =>
      [...workouts.values()]
        .filter((w) => !w.isActive && ids.some((id) => w.exerciseOf(id)))
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, limit)
        .map(copy),
    save: async (w) => void workouts.set(w.id.value, copy(w)),
    delete: async (id) => workouts.delete(id),
  };
  const routineRepo: RoutineRepositoryPort = {
    nextId: oid,
    nextDayId: oid,
    findById: async (id) => routines.get(id) ?? null,
    list: async () => [...routines.values()],
    save: async (r) => void routines.set(r.id.value, r),
    delete: async (id) => routines.delete(id),
  };
  const catalog = Object.entries(IDS).map(([name, id]) => ({
    id, name, muscle_group: "otro", equipment: "otro", is_bodyweight: name === "Dead Bug", slug: name === "Running, Treadmill" ? "Running_Treadmill" : null,
  }));
  const exerciseRepo: ExerciseRepositoryPort = {
    findByIds: async (ids) => catalog.filter((c) => ids.includes(c.id)),
    findById: async (id) => catalog.find((c) => c.id === id) ?? null,
    findBySlug: async (slug) => catalog.find((c) => c.slug === slug) ?? null,
  };

  const planner = new SessionPlanner({ workoutRepo, exerciseRepo, progression: new ProgressionService() });
  const { id: routineId } = await new CreateRoutineUseCase({ routineRepo }).execute({ user_id: USER, ...buildRoutine(IDS) });
  const start = new StartWorkoutUseCase({ workoutRepo, routineRepo, planner });
  const update = new UpdateWorkoutUseCase({ workoutRepo });
  const today = new GetTodayUseCase({ workoutRepo, routineRepo, planner });

  return {
    workouts, routineId,
    align: new AlignHistoryUseCase({ workoutRepo, routineRepo }),
    logRun: new LogRunUseCase({ workoutRepo, exerciseRepo }),
    today: () => today.execute({ user_id: USER, routine_id: routineId, week_start: startOfWeek(new Date()) }),
    /** Hace un día del plan marcando `sets` series del primer ejercicio. */
    async train(day_index: number, sets: number) {
      const { id } = await start.execute({ user_id: USER, routine_id: routineId, day_index });
      const w = workouts.get(id)!;
      await update.execute({
        user_id: USER, workout_id: id, status: "finalizado",
        exercises: w.exercises.map((e, i) => ({
          exerciseId: e.exercise_id.value, name: e.name, muscleGroup: e.muscle_group, restSec: e.rest_sec, notes: e.notes, suggestion: e.suggestion, block: e.block,
          sets: e.sets.map((s, k) => ({ reps: s.reps, weight: s.weight, rpe: null, durationSec: null, distanceKm: null, warmup: false, done: i === 0 && k < sets })),
        })),
      });
      // El ciclo ordena por hora de fin: dos entrenos no pueden acabar a la vez.
      await new Promise((r) => setTimeout(r, 3));
      return w;
    },
    past(title: string, days: number, weight: number, reps = 10, extra: Partial<Parameters<typeof Workout.reconstitute>[0]> = {}) {
      const at = ago(days);
      const w = Workout.reconstitute({
        id: oid(), user_id: USER, routine_id: null, day_name: "", title, date: at, started_at: at, finished_at: at, duration_sec: 3600, status: "finalizado", notes: "",
        exercises: [
          { exercise_id: BENCH, name: "Barbell Bench Press - Medium Grip", muscle_group: "pecho", rest_sec: 90, notes: "", suggestion: "", sets: Array.from({ length: 4 }, () => ({ reps, weight, done: true })) },
          { exercise_id: IDS["Pendlay Row (Barbell)"], name: "Pendlay Row (Barbell)", muscle_group: "espalda", rest_sec: 90, notes: "", suggestion: "", sets: [{ reps: 8, weight: 52, done: true }] },
          { exercise_id: IDS["Gorilla Row (Kettlebell)"], name: "Gorilla Row (Kettlebell)", muscle_group: "espalda", rest_sec: 90, notes: "", suggestion: "", sets: [{ reps: 18, weight: 10, done: true }] },
        ],
        ...extra,
      });
      workouts.set(w.id.value, w);
      return w.id.value;
    },
  };
}

const nextName = (t: Awaited<ReturnType<GetTodayUseCase["execute"]>>) => t.items[t.next]?.name;

test("el plan alterna Tabla 1, Tabla 2 y carrera, y vuelve a empezar", async () => {
  const w = await world();
  assert.equal(nextName(await w.today()), "Tabla 1");
  await w.train(0, 0);
  assert.equal(nextName(await w.today()), "Tabla 1", "una sesión sin series no cuenta");
  await w.train(0, 2);
  assert.equal(nextName(await w.today()), "Tabla 2");
  await w.train(1, 2);
  assert.equal(nextName(await w.today()), "Carrera, día 1");
  await w.logRun.execute({ user_id: USER, day: 1, duration_sec: 1500, completed: true });
  const t = await w.today();
  assert.equal(nextName(t), "Tabla 1");
  assert.equal(t.items[2].name, "Carrera, día 2");
});

test("una carrera a medias no marca el día como hecho", async () => {
  const w = await world();
  await w.logRun.execute({ user_id: USER, day: 1, duration_sec: 100, completed: false });
  assert.equal((await w.today()).items[2].name, "Carrera, día 1");
});

test("la portada enseña las mismas cargas con las que se empieza", async () => {
  const w = await world();
  w.past("vieja", 130, 75, 8);
  const shown = (await w.today()).items[0];
  assert.equal(shown.kind, "strength");
  const { id } = { id: (await w.train(0, 1)).id.value };
  const started = w.workouts.get(id)!;
  if (shown.kind === "strength") {
    assert.deepEqual(shown.exercises.map((e) => e.weight), started.exercises.map((e) => e.sets[0].weight));
    assert.deepEqual([shown.exercises[0].last?.weight, shown.exercises[0].last?.reps], [75, 8]);
    assert.equal(shown.exercises[0].weight, 55, "tras 4 meses, en torno al 70 %");
  }
});

test("sin parón progresa y con cinco semanas baja al 85 %", async () => {
  for (const [days, expected] of [[5, 65], [35, 50]] as const) {
    const w = await world();
    w.past("x", days, 60, 10);
    const item = (await w.today()).items[0];
    assert.equal(item.kind === "strength" && item.exercises[0].weight, expected);
  }
});

test("el historial de Hevy pasa al formato del plan sin cambiar lo entrenado", async () => {
  const w = await world();
  const a = w.past("Tabla 1", 200, 72);
  const b = w.past("Tabla 1 .", 190, 80);
  const other = w.past("Dia 1", 220, 52);
  const ppl = w.past("PPL · casa · 1 · Push", 100, 75, 8, { routine_id: "f".repeat(24), day_name: "1 · Push", duration_sec: 129 * 86400 });
  const before = new Map([...w.workouts].map(([id, x]) => [id, x.toProps()]));

  const dry = await w.align.execute({ user_id: USER, routine_id: w.routineId, dry_run: true });
  assert.equal(dry.changed.length, 4);
  assert.deepEqual(w.workouts.get(a)!.toProps(), before.get(a), "el ensayo no escribe");

  await w.align.execute({ user_id: USER, routine_id: w.routineId });
  for (const id of [a, b]) {
    const x = w.workouts.get(id)!;
    assert.equal(x.title, "Preparación física · Tabla 1");
    assert.equal(x.day_name, "Tabla 1");
    assert.equal(x.routine_id?.value, w.routineId);
    assert.deepEqual(x.exercises.map((e) => [e.name, e.block]), [["Press de banca", ""], ["Remo con barra", "Pareja 1"], ["Remo gorila con kettlebell", ""]]);
  }
  assert.equal(w.workouts.get(other)!.title, "Dia 1");
  assert.equal(w.workouts.get(ppl)!.routine_id?.value, "f".repeat(24), "lo de otro plan sigue siendo suyo");
  assert.equal(w.workouts.get(ppl)!.duration_sec, 0, "129 días abierta no es una duración");

  for (const [id, old] of before) {
    const now = w.workouts.get(id)!.toProps();
    assert.deepEqual(now.exercises.map((e) => e.sets), old.exercises.map((e) => e.sets));
    assert.deepEqual(now.exercises.map((e) => e.exercise_id), old.exercises.map((e) => e.exercise_id));
    assert.deepEqual([now.date, now.started_at, now.finished_at, now.notes], [old.date, old.started_at, old.finished_at, old.notes]);
  }
  assert.equal((await w.align.execute({ user_id: USER, routine_id: w.routineId })).changed.length, 0, "repetirlo no cambia nada");

  const t = await w.today();
  assert.equal(nextName(t), "Tabla 2", "el historial cuenta para saber qué toca");
  assert.deepEqual(t.lifts.find((l) => l.name === "Press de banca")!.points.map((p) => p.weight), [52, 72, 80, 75]);
});

test("ejercicio a ejercicio; los circuitos, por vueltas solo si se pide", () => {
  const e = (block: string, n: number, done = 0) => ({ block, sets: Array.from({ length: n }, (_, i) => ({ done: i < done })) });
  const flat = (x: { ex: number; set: number }[]) => x.map((p) => `${p.ex}.${p.set}`).join(" ");
  assert.equal(flat(sessionOrder([e("", 2), e("A", 2), e("A", 3), e("A", 1), e("B", 1)], true)), "0.0 0.1 1.0 2.0 3.0 1.1 2.1 2.2 4.0");
  assert.equal(flat(sessionOrder([e("A", 2), e("A", 2)], true)), "0.0 0.1 1.0 1.1");
  assert.deepEqual(nextPending([e("A", 3), e("A", 3)], { ex: 0, set: 0 }, true), { ex: 0, set: 1 });
  assert.deepEqual(nextPending([e("A", 2), e("A", 2), e("A", 2)], { ex: 2, set: 0 }, true), { ex: 0, set: 1 });
  assert.equal(nextPending([e("", 2, 2)], null, true), null);
  const circuit = [e("A", 3, 1), e("A", 3), e("A", 3)];
  assert.deepEqual(nextPending(circuit, { ex: 0, set: 0 }, false), { ex: 0, set: 1 });
  assert.deepEqual(nextPending(circuit, { ex: 0, set: 2 }, false), { ex: 1, set: 0 });
});

test("sacar un ejercicio del circuito lo deja suelto detrás y no pierde nada", () => {
  const e = (name: string, block: string, restSec: number) => ({ name, block, restSec });
  const flat = (x: ReturnType<typeof e>[]) => x.map((i) => `${i.name}:${i.block}:${i.restSec}`).join(" ");
  const list = [e("a", "C1", 90), e("b", "C2", 0), e("c", "C2", 0), e("d", "C2", 150), e("f", "", 60)];
  assert.equal(flat(leaveCircuit(list, 1)), "a:C1:90 c:C2:0 d:C2:150 b::150 f::60");
  assert.equal(flat(leaveCircuit(list, 2)), "a:C1:90 b:C2:0 d:C2:150 c::150 f::60");
  assert.equal(flat(leaveCircuit(list, 3)), "a:C1:90 b:C2:0 c:C2:150 d::150 f::60", "el descanso pasa al nuevo último");
  assert.equal(flat(leaveCircuit(list, 4)), flat(list));
});

test("lo que toca sigue a lo último hecho", () => {
  assert.equal(nextInCycle(["a", "b"], []), 0);
  assert.equal(nextInCycle(["a", "b", "c"], ["x", "b", "a"]), 2);
  assert.equal(nextInCycle([], ["a"]), -1);
});

test("domain no importa nada de fuera; application solo conoce domain", () => {
  const forbidden = {
    domain: /from "(@\/(app|application|infrastructure)\/|next|react|mongoose)/,
    application: /from "(@\/(app|infrastructure)\/|next|react|mongoose)/,
  };
  for (const [layer, bad] of Object.entries(forbidden)) {
    const files = (readdirSync(`src/${layer}`, { recursive: true }) as string[]).filter((f) => f.endsWith(".ts"));
    assert.ok(files.length > 0);
    for (const f of files) assert.doesNotMatch(readFileSync(`src/${layer}/${f}`, "utf8"), bad, f);
  }
});

test("seguir un entreno a medias conserva lo hecho, su fecha y el tiempo entrenado", () => {
  const set = { reps: 10, weight: 50, warmup: false };
  const w = Workout.start({
    id: oid(),
    user_id: USER,
    title: "Tabla 1",
    started_at: ago(2),
    exercises: [{ exercise_id: BENCH, name: "Press", muscle_group: "pecho", rest_sec: 90, notes: "", suggestion: "", sets: [{ ...set, done: true }, { ...set, done: false }] }],
  });
  w.finish(new Date(ago(2).getTime() + 3600_000));
  const day = w.date;
  const trained = w.duration_sec;

  const resumed = new Date();
  w.reopen(resumed);
  assert.ok(w.isActive && w.hasPendingSets && w.finished_at === null);
  assert.equal(w.totalSets, 1);

  w.finish(new Date(resumed.getTime() + 600_000));
  assert.equal(w.duration_sec, trained + 600);
  assert.equal(w.date, day);
});

test("el usuario propuesto sale del nombre y siempre es válido", () => {
  assert.equal(Profile.suggest("Xavi Lara"), "xavilara");
  assert.equal(Profile.suggest("Íñigo Núñez", 2), "inigonunez2");
  for (const name of ["李", "A", "Un nombre larguísimo de verdad que no cabe"]) {
    const username = Profile.suggest(name, 12);
    assert.equal(Profile.create({ user_id: USER, username, name, bio: "", is_private: true }).username, username);
  }
});

test("el fin del descanso avisa una vez, y no si se ha cambiado o cancelado", async () => {
  const jobs: { when: Date; job: () => Promise<void> }[] = [];
  const sent: string[] = [];
  let saved: RestReminder | null = null;
  const rest = new RestReminderUseCase({
    restRepo: {
      save: async (r) => void (saved = r),
      cancel: async () => void (saved = null),
      take: async (_user, at) => {
        const found = saved?.fire_at.getTime() === at.getTime() ? saved : null;
        if (found) saved = null;
        return found;
      },
      pending: async () => (saved ? [saved] : []),
    },
    deviceRepo: { listOf: async () => [{ endpoint: "x", p256dh: "", auth: "" }], save: async () => {}, remove: async () => {}, removeOf: async () => {} },
    scheduler: { at: (when, job) => void jobs.push({ when, job }) },
    notify: { execute: async (_user, m) => void sent.push(m.body) },
  });
  const start = (inMs: number, next: string) => rest.start(USER, { workoutId: oid(), inMs, next });
  const runAll = async () => { for (const j of jobs.splice(0)) await j.job(); };

  await start(1000, "Remo");
  await start(2000, "Zancada");
  await runAll();
  assert.deepEqual(sent, ["Toca: Zancada"], "solo el último descanso");

  await start(1000, "Curl");
  await rest.cancel(USER);
  await runAll();
  assert.equal(sent.length, 1, "cancelado no suena");

  await start(1000, "Press");
  await rest.resume();
  await runAll();
  assert.deepEqual(sent.slice(1), ["Toca: Press"], "tras reiniciar suena, y una sola vez");
});
