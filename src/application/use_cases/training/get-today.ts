// Use case: GetToday (BC training). Todo lo de la portada: qué toca y con qué
// cargas, cómo va la semana y cómo evolucionan los ejercicios principales.

import { RUN_PLAN, plannedSeconds, stepsFor, type RunStep } from "@/domain/value_objects/training/run-plan";
import type { RoutineRepositoryPort } from "@/application/ports/training/routine-repository-port";
import type { WorkoutRepositoryPort } from "@/application/ports/training/workout-repository-port";
import type { PlannedExercise, SessionPlanner } from "@/application/services/session-planner";
import { runDayName } from "@/application/use_cases/training/log-run";
import { nextInCycle } from "@/domain/services/training/plan-cycle-service";

export type TodayExercise = {
  name: string;
  slug: string | null;
  block: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  weight: number;
  last: { weight: number; reps: number; date: string } | null;
};

export type TodayItem =
  | {
      kind: "strength";
      name: string;
      routineId: string;
      dayId: string;
      dayIndex: number;
      seconds: number;
      exercises: TodayExercise[];
    }
  | { kind: "run"; name: string; day: number; summary: string; seconds: number; steps: RunStep[] };

export interface TodayDto {
  active: { id: string; title: string; startedAt: string; doneSets: number; totalSets: number } | null;
  planName: string | null;
  items: TodayItem[];
  /** Posición en `items` de lo que toca; -1 si no hay plan. */
  next: number;
  /** Fechas entrenadas desde el lunes. */
  weekDates: string[];
  lifts: { name: string; points: { date: string; weight: number }[] }[];
  recent: { id: string; title: string; date: string; totalSets: number; totalVolume: number; durationSec: number }[];
}

const RUN_KEY = "run";
const isRun = (dayName: string) => dayName.startsWith("Carrera · Día ");

/** Segundos de una serie, para calcular cuánto dura el día. */
const SET_SEC = 45;
const WARMUP_SEC = 600;

const toExercise = (p: PlannedExercise): TodayExercise => ({
  name: p.name,
  slug: p.slug,
  block: p.block,
  sets: p.target_sets,
  repsMin: p.reps_min,
  repsMax: p.reps_max,
  weight: p.weight,
  last: p.last && { weight: p.last.weight, reps: p.last.reps, date: p.last.date.toISOString() },
});

export class GetTodayUseCase {
  constructor(
    private readonly deps: {
      workoutRepo: WorkoutRepositoryPort;
      routineRepo: RoutineRepositoryPort;
      planner: SessionPlanner;
    },
  ) {}

  async execute(input: { user_id: string; routine_id: string | null; week_start: Date }): Promise<TodayDto> {
    const [active, routine, finished] = await Promise.all([
      this.deps.workoutRepo.findActive(input.user_id),
      input.routine_id ? this.deps.routineRepo.findById(input.routine_id, input.user_id) : null,
      this.deps.workoutRepo.list(input.user_id, { status: "finalizado", limit: 200 }),
    ]);

    // Una sesión cerrada sin ninguna serie no cuenta como hecha.
    // Manda cuándo se acabó: una carrera se guarda al terminar, con su inicio atrás.
    const endedAt = (w: (typeof finished)[number]) => (w.finished_at ?? w.date).getTime();
    const done = finished.filter((w) => w.totalSets > 0).sort((a, b) => endedAt(b) - endedAt(a));

    const days = (routine?.days ?? []).map((day, index) => ({ day, index })).filter(({ day }) => day.exercises.length > 0);
    const plans = await Promise.all(days.map(({ day }) => this.deps.planner.plan(input.user_id, day.exercises)));

    const items: TodayItem[] = days.map(({ day, index }, i) => ({
      kind: "strength",
      name: day.name,
      routineId: routine!.id.value,
      dayId: day.id.value,
      dayIndex: index,
      seconds: plans[i].reduce((acc, e) => acc + e.target_sets * (SET_SEC + e.rest_sec), WARMUP_SEC),
      exercises: plans[i].map(toExercise),
    }));

    if (routine?.includes_running) {
      const ran = new Set(done.map((w) => w.day_name));
      const run = RUN_PLAN.find((d) => !ran.has(runDayName(d.day)));
      if (run) {
        const steps = stepsFor(run, true);
        items.push({
          kind: "run",
          name: `Carrera, día ${run.day}`,
          day: run.day,
          summary: run.summary,
          seconds: plannedSeconds(steps),
          steps,
        });
      }
    }

    const cycle = items.map((i) => (i.kind === "run" ? RUN_KEY : i.name));
    const history = done
      .filter((w) => isRun(w.day_name) || w.routine_id?.value === routine?.id.value)
      .map((w) => (isRun(w.day_name) ? RUN_KEY : w.day_name));

    // Principales: los que el plan hace sueltos, fuera de los circuitos.
    const main = new Map(
      days.flatMap(({ day }) => day.exercises.filter((e) => !e.block)).map((e) => [e.exercise_id.value, e.name]),
    );
    const lifts = [...main]
      .map(([id, name]) => ({
        name,
        points: done
          .map((w) => ({ date: w.date, top: w.exerciseOf(id)?.topSet }))
          .filter((p) => p.top && p.top.weight > 0)
          .map((p) => ({ date: p.date.toISOString(), weight: p.top!.weight }))
          .sort((a, b) => a.date.localeCompare(b.date)),
      }))
      .filter((l) => l.points.length > 0)
      .slice(0, 4);

    const sets = active?.exercises.flatMap((e) => e.sets) ?? [];
    return {
      active: active && {
        id: active.id.value,
        title: active.title,
        startedAt: active.started_at.toISOString(),
        doneSets: sets.filter((s) => s.done).length,
        totalSets: sets.length,
      },
      planName: routine?.name ?? null,
      items,
      next: nextInCycle(cycle, history),
      weekDates: done.filter((w) => w.date >= input.week_start).map((w) => w.date.toISOString()),
      lifts,
      recent: done.slice(0, 4).map((w) => ({
        id: w.id.value,
        title: w.title,
        date: w.date.toISOString(),
        totalSets: w.totalSets,
        totalVolume: w.totalVolume,
        durationSec: w.duration_sec,
      })),
    };
  }
}
