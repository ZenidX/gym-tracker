"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";
import { setsVolume } from "@/domain/services/training/set-metrics";
import { compactKg, cx, formatClock } from "@/infrastructure/ui/format";
import { IconCheck, IconClose, IconExpand, IconPlus, IconTrash } from "./icons";
import { ExercisePicker, type PickerExercise } from "./exercise-picker";
import { RestTimer } from "./rest-timer";
import { ExerciseSheet } from "./exercise-sheet";
import { ProgressionService } from "@/domain/services/training/progression-service";
import { WorkoutSet } from "@/domain/value_objects/training/workout-set";
import { displayName } from "@/domain/services/catalog/exercise-names";
import { inCircuit, leaveCircuit, nextPending, type SetPosition } from "@/domain/services/training/session-order";
import { CircuitMode } from "./circuit-mode";
import { GuidedSession } from "./guided-session";
import { remindRest } from "./push";
import { PushPrompt } from "./push-settings";
import { SessionOutline } from "./session-outline";
import { splitNotes, VideoLink } from "./video-link";

export type SessionSet = {
  reps: number;
  weight: number;
  rpe: number | null;
  done: boolean;
  warmup: boolean;
};

export type SessionExercise = {
  exerciseId: string;
  name: string;
  /** Ruta de la foto del catálogo; null en ejercicios propios. */
  image?: string | null;
  isBodyweight?: boolean;
  muscleGroup: string;
  restSec: number;
  notes: string;
  suggestion: string;
  /** Ejercicios seguidos con el mismo bloque: circuito. */
  block: string;
  sets: SessionSet[];
};

export type SessionWorkout = {
  id: string;
  title: string;
  notes: string;
  startedAt: string;
  warmup: { text: string; url: string }[];
  exercises: SessionExercise[];
};

const ROUNDS_KEY = "gym:circuit-rounds";

const emptySet = (from?: SessionSet): SessionSet => ({
  reps: from?.reps ?? 0,
  weight: from?.weight ?? 0,
  rpe: null,
  done: false,
  warmup: false,
});

/** Un número fuera de rango haría fallar el guardado de toda la sesión. */
function clamp(value: string, max: number) {
  return Math.min(max, Math.max(0, Number(value) || 0));
}

/** Lo que se hizo en esa misma serie la última vez. */
function previousSet(last: { reps: number; weight: number } | undefined, warmup: boolean) {
  if (!last || warmup) return "—";
  return last.weight > 0 ? `${last.weight.toLocaleString("es-ES")} × ${last.reps}` : `× ${last.reps}`;
}

export function WorkoutSession({ initial }: { initial: SessionWorkout }) {
  const router = useRouter();
  const [exercises, setExercises] = useState<SessionExercise[]>(initial.exercises);
  const [notes, setNotes] = useState(initial.notes);
  const [title, setTitle] = useState(initial.title);
  const [picker, setPicker] = useState(false);
  const [rest, setRest] = useState<{ endsAt: number; next: string | null; floating?: boolean } | null>(null);
  // En pantalla ancha se ven a la vez la serie que toca y la lista. En el móvil
  // no caben: se entrena sobre la lista y la guía es opcional.
  const [guided, setGuided] = useState(false);
  // Los circuitos, ejercicio a ejercicio salvo que se pida por vueltas.
  const [rounds, setRounds] = useState(false);
  const [chosen, setPosition] = useState<SetPosition | null>(() => nextPending(initial.exercises, null, false));
  // La serie elegida puede haberse borrado, o haber series nuevas tras acabar.
  const position = chosen && exercises[chosen.ex]?.sets[chosen.set] ? chosen : nextPending(exercises, null, rounds);
  const [elapsed, setElapsed] = useState(0);
  // Foto desplegada, una a la vez: la necesitas la primera vez que haces un
  // ejercicio, y el resto de la sesión estorba scroll.
  const [fotoAbierta, setFotoAbierta] = useState<string | null>(null);
  // Ficha abierta sobre la sesión (nunca navegando: se perdería el entreno).
  const [ficha, setFicha] = useState<string | null>(null);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [finishing, setFinishing] = useState(false);
  const [history, setHistory] = useState<Record<string, { reps: number; weight: number }[]>>({});

  const dirty = useRef(false);

  /* El descanso va por su cuenta: su hora de fin sobrevive a recargar o salir. */
  const restKey = `gym:rest:${initial.id}`;
  const restReady = useRef(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(restKey) ?? "null");
      if (saved?.endsAt > Date.now()) setRest(saved);
    } catch {
      // sin almacenamiento: el reloj vive solo en esta página
    }
  }, [restKey]);
  useEffect(() => {
    if (!restReady.current) {
      restReady.current = true;
      return;
    }
    try {
      if (rest) localStorage.setItem(restKey, JSON.stringify(rest));
      else localStorage.removeItem(restKey);
    } catch {
      // ídem
    }
  }, [rest, restKey]);

  /* Y el servidor avisa al móvil cuando acaba, por si está bloqueado. */
  const restEndsAt = rest?.endsAt ?? null;
  const restNext = rest?.next ?? null;
  const reminded = useRef(0);
  useEffect(() => {
    if (restEndsAt) remindRest({ workoutId: initial.id, endsAt: restEndsAt, next: restNext });
    // Si ya había acabado no se cancela: puede estar sonando en otro dispositivo.
    else if (reminded.current > Date.now()) remindRest(null);
    reminded.current = restEndsAt ?? 0;
  }, [restEndsAt, restNext, initial.id]);

  /* La forma de hacer los circuitos se recuerda de un entreno a otro. */
  useEffect(() => {
    try {
      if (localStorage.getItem(ROUNDS_KEY) !== "1") return;
      setRounds(true);
      setPosition(nextPending(initial.exercises, null, true));
    } catch {
      // ídem
    }
  }, [initial.exercises]);

  function changeRounds(on: boolean) {
    setRounds(on);
    try {
      localStorage.setItem(ROUNDS_KEY, on ? "1" : "0");
    } catch {
      // ídem
    }
  }

  /* Al volver a un entreno empezado, la lista se abre por donde ibas. */
  const resumeAt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (initial.exercises.some((e) => e.sets.some((s) => s.done))) resumeAt.current?.scrollIntoView({ block: "start" });
  }, [initial.exercises]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Cronómetro de la sesión */
  useEffect(() => {
    const start = new Date(initial.startedAt).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [initial.startedAt]);

  /* Último registro de cada ejercicio, para orientar el peso */
  useEffect(() => {
    const missing = exercises.map((e) => e.exerciseId).filter((id) => !(id in history));
    if (missing.length === 0) return;
    for (const id of missing) {
      setHistory((h) => ({ ...h, [id]: [] }));
      api<{ lastSets: { reps: number; weight: number }[] }>(`/api/stats/exercise?id=${id}`)
        .then((r) => setHistory((h) => ({ ...h, [id]: r.lastSets })))
        .catch(() => {});
    }
  }, [exercises, history]);

  const save = useCallback(
    async (payload?: Partial<{ status: "finalizado" }>) => {
      setSaving("saving");
      try {
        await api(`/api/workouts/${initial.id}`, {
          method: "PATCH",
          json: { title, notes, exercises, ...payload },
        });
        dirty.current = false;
        setSaving("saved");
        setTimeout(() => setSaving((s) => (s === "saved" ? "idle" : s)), 1500);
      } catch {
        setSaving("error");
      }
    },
    [initial.id, title, notes, exercises],
  );

  /* Autoguardado con debounce */
  useEffect(() => {
    if (!dirty.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void save(), 400);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [exercises, notes, title, save]);

  function mutate(fn: (draft: SessionExercise[]) => SessionExercise[]) {
    dirty.current = true;
    setExercises((prev) => fn(structuredClone(prev)));
  }

  function updateSet(exIdx: number, setIdx: number, patch: Partial<SessionSet>) {
    mutate((draft) => {
      draft[exIdx].sets[setIdx] = { ...draft[exIdx].sets[setIdx], ...patch };
      return draft;
    });
  }

  /** Moverse por la sesión no corta el descanso: el reloj se queda flotando. */
  function moveTo(to: SetPosition) {
    setPosition(to);
    setRest((r) => r && { ...r, floating: true });
  }

  function startRest(seconds: number, next: string | null) {
    setRest({ endsAt: Date.now() + seconds * 1000, next });
  }

  /** El descanso completo de su bloque: en el plan solo lo lleva el último ejercicio. */
  function fullRest(exIdx: number) {
    const { block, restSec } = exercises[exIdx];
    const inBlock = block ? exercises.filter((e) => e.block === block).map((e) => e.restSec) : [];
    return Math.max(restSec, ...inBlock);
  }

  /** Descanso a mano. */
  function restNow(exIdx: number) {
    startRest(fullRest(exIdx) || 90, exercises[exIdx].name);
  }

  /** En la guía, repasar una serie ya hecha no la desmarca. */
  function markDone(at: SetPosition) {
    if (exercises[at.ex].sets[at.set].done) setPosition(nextPending(exercises, at, rounds));
    else toggleDone(at.ex, at.set);
  }

  function toggleDone(exIdx: number, setIdx: number) {
    const willBeDone = !exercises[exIdx].sets[setIdx].done;
    updateSet(exIdx, setIdx, { done: willBeDone });
    if (willBeDone) {
      const upcoming = nextPending(exercises, { ex: exIdx, set: setIdx }, rounds);
      setPosition(upcoming);
      const next = upcoming ? exercises[upcoming.ex].name : null;
      const restSec = rounds && inCircuit(exercises, exIdx) ? exercises[exIdx].restSec : exercises[exIdx].restSec || fullRest(exIdx);
      // Tras la última serie no hay nada para lo que descansar.
      if (restSec > 0 && upcoming) startRest(restSec, next);
      navigator.vibrate?.(30);
    } else {
      setPosition({ ex: exIdx, set: setIdx });
    }
  }

  /** Lo que se cambia en una serie vale para las que quedan de ese ejercicio. */
  function updateFromHere(at: SetPosition, patch: Partial<SessionSet>) {
    mutate((draft) => {
      draft[at.ex].sets.forEach((s, i) => {
        if (i === at.set || (i > at.set && !s.done)) Object.assign(s, patch);
      });
      return draft;
    });
  }

  function openGuide() {
    setPosition(nextPending(exercises, null, rounds));
    setGuided(true);
  }

  function addSet(exIdx: number) {
    mutate((draft) => {
      const last = draft[exIdx].sets.at(-1);
      draft[exIdx].sets.push(emptySet(last));
      return draft;
    });
  }

  function removeSet(exIdx: number, setIdx: number) {
    mutate((draft) => {
      draft[exIdx].sets.splice(setIdx, 1);
      return draft;
    });
  }

  function removeExercise(exIdx: number) {
    mutate((draft) => {
      draft.splice(exIdx, 1);
      return draft;
    });
  }

  function takeOutOfCircuit(exIdx: number) {
    const list = leaveCircuit(exercises, exIdx);
    mutate(() => list);
    // La serie que toca sigue siendo la misma aunque su ejercicio cambie de sitio.
    const to = list.findIndex((e, i) => i >= exIdx && !e.block);
    setPosition((p) => {
      if (!p || p.ex < exIdx || p.ex > to) return p;
      return { ...p, ex: p.ex === exIdx ? to : p.ex - 1 };
    });
  }

  async function addExercise(ex: PickerExercise) {
    setPicker(false);

    // Prellenar desde la última vez: mismo criterio de progresión que al cargar
    // una sesión desde rutina, pero con el rango por defecto.
    let sets = [emptySet(), emptySet(), emptySet()];
    let suggestion = "";
    try {
      const r = await api<{ last: { date: string } | null; lastSets: { reps: number; weight: number }[] }>(
        `/api/stats/exercise?id=${ex.id}`,
      );
      const past = (r.lastSets ?? []).map((s) => WorkoutSet.create({ ...s, done: true }));
      const daysOff = r.last ? Math.floor((Date.now() - new Date(r.last.date).getTime()) / 86_400_000) : 0;
      const s = new ProgressionService().suggest(past, null, { isBodyweight: ex.isBodyweight, daysOff });
      if (s.action !== "inicio") {
        sets = [0, 1, 2].map(() => ({ reps: s.reps, weight: s.weight, rpe: null, done: false, warmup: false }));
        suggestion = s.reason;
      }
    } catch {
      // sin histórico o sin red: se queda con las series vacías
    }

    mutate((draft) => {
      draft.push({
        exerciseId: ex.id,
        name: displayName(ex.name),
        image: ex.image ?? null,
        muscleGroup: ex.muscleGroup,
        restSec: 90,
        notes: "",
        suggestion,
        block: "",
        sets,
      });
      return draft;
    });
  }

  async function finish() {
    if (doneSets === 0) return discard("No has marcado ninguna serie. ¿Descartar el entrenamiento?");
    const left = allSets.filter((s) => !s.done).length;
    if (left > 0 && !confirm(`Te quedan ${left} series. ¿Terminar ya?`)) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setFinishing(true);
    try {
      await api(`/api/workouts/${initial.id}`, {
        method: "PATCH",
        json: { title, notes, exercises, status: "finalizado" },
      });
      setRest(null);
      router.push(`/historial/${initial.id}`);
      router.refresh();
    } catch {
      setFinishing(false);
      setSaving("error");
    }
  }

  async function discard(question = `¿Descartar este entrenamiento? Se borrará por completo, con sus ${doneSets} series hechas.`) {
    if (!confirm(question)) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    await api(`/api/workouts/${initial.id}`, { method: "DELETE" });
    setRest(null);
    router.push("/");
    router.refresh();
  }

  const allSets = exercises.flatMap((e) => e.sets);
  const volume = setsVolume(allSets);
  const doneSets = allSets.filter((s) => s.done && !s.warmup).length;
  const resumeIdx = initial.exercises.findIndex((e) => e.sets.some((s) => !s.done));

  return (
    <div className={"space-y-4"}>
      <div className="sticky top-[57px] z-20 -mx-4 border-b border-ink-800 bg-ink-950/95 px-4 py-3 backdrop-blur md:top-0 md:-mx-8 md:px-8">
        <div className="flex items-center justify-between gap-3">
          <input
            value={title}
            onChange={(e) => {
              dirty.current = true;
              setTitle(e.target.value);
            }}
            className="min-w-0 flex-1 bg-transparent text-lg font-bold outline-none"
          />
          <button onClick={finish} disabled={finishing} className="btn-ghost shrink-0 px-3 py-2 text-xs">
            {finishing ? "…" : "Terminar"}
          </button>
        </div>
        <div className="mt-1 flex items-center gap-3 text-xs text-ink-400">
          <span className="font-mono tabular-nums">{formatClock(elapsed)}</span>
          <span>
            {doneSets} de {allSets.length} series
          </span>
          <span className="ml-auto">
            {saving === "saving" && "guardando…"}
            {saving === "saved" && "guardado"}
            {saving === "error" && <span className="text-red-400">error al guardar</span>}
          </span>
        </div>
      </div>

      {initial.warmup.length > 0 && doneSets === 0 && (
        <details className="card">
          <summary className="cursor-pointer text-sm font-semibold">Calentamiento · {initial.warmup.length} pasos</summary>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-300">
            {initial.warmup.map((s) => (
              <li key={s.text}>
                {s.text}
                {s.url && (
                  <>
                    {" "}
                    <VideoLink url={s.url} />
                  </>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}

      <PushPrompt />

      {exercises.length > 0 && (
        <div role="group" aria-label="Cómo ver la sesión" className="grid grid-cols-2 gap-1 rounded-xl bg-ink-850 p-1 lg:hidden">
          {[false, true].map((mode) => (
            <button
              key={String(mode)}
              onClick={() => (mode ? openGuide() : setGuided(false))}
              aria-pressed={guided === mode}
              className={cx(
                "min-h-10 rounded-lg text-sm font-semibold",
                guided === mode ? "bg-ink-700 text-ink-100" : "text-ink-400 hover:text-ink-100",
              )}
            >
              {mode ? "Serie a serie" : "Todas las series"}
            </button>
          ))}
        </div>
      )}

      <div className={cx(exercises.length > 0 && "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]")}>
      {exercises.length > 0 && (
        <div className={cx("space-y-6 lg:sticky lg:top-24", !guided && !rest && "hidden lg:block")}>
          {rest && (
            <RestTimer
              endsAt={rest.endsAt}
              next={rest.next}
              floating={!guided || !!rest.floating}
              onExtend={() => setRest((r) => r && { ...r, endsAt: r.endsAt + 30_000 })}
              onDone={() => setRest(null)}
            />
          )}
          <div className={cx((!guided || (rest && !rest.floating)) && "hidden", rest ? "lg:hidden" : "lg:block")}>
            <GuidedSession
              exercises={exercises}
              position={position}
              volume={volume}
              rounds={rounds}
              onRoundsChange={changeRounds}
              finishing={finishing}
              onChange={(patch) => position && updateFromHere(position, patch)}
              onDone={() => position && markDone(position)}
              onUndo={() => position && toggleDone(position.ex, position.set)}
              onRest={() => position && restNow(position.ex)}
              onMove={moveTo}
              onFinish={finish}
              onShowSheet={() => position && setFicha(exercises[position.ex].exerciseId)}
            />
          </div>
          {guided && (
            <div className="lg:hidden">
              <SessionOutline exercises={exercises} current={position} onJump={moveTo} />
            </div>
          )}
        </div>
      )}

      <div className={cx("min-w-0 space-y-4", guided && "hidden lg:block")}>
      {exercises.length === 0 && (
        <p className="card text-sm text-ink-400">Añade el primer ejercicio para empezar.</p>
      )}

      {exercises.map((ex, exIdx) => {
        const clave = `${ex.exerciseId}-${exIdx}`;
        const fotoVisible = ex.image && fotoAbierta === clave;
        const startsBlock = ex.block && exercises[exIdx - 1]?.block !== ex.block;
        const { note, video } = splitNotes(ex.notes);

        return (
        <div key={clave} ref={exIdx === resumeIdx ? resumeAt : undefined} className="scroll-mt-36 space-y-2 md:scroll-mt-24">
        {startsBlock && (
          <div className="px-1 pt-2">
            <div className="text-sm font-bold text-lime-accent">{ex.block}</div>
            {inCircuit(exercises, exIdx) && (
              <CircuitMode rounds={rounds} onChange={changeRounds} />
            )}
          </div>
        )}
        <div className={cx("card space-y-3 overflow-hidden p-0", ex.block && "border-l-4 border-l-lime-accent/60")}>
          {fotoVisible && (
            <button
              type="button"
              onClick={() => setFotoAbierta(null)}
              className="relative block h-[150px] w-full bg-ink-800"
              aria-label="Ocultar la foto"
            >
              <Image src={ex.image!} alt={ex.name} fill sizes="(max-width: 640px) 100vw, 480px" className="object-cover" />
              <span className="absolute right-2 top-2 flex rounded-full bg-ink-950/70 p-1.5 text-ink-100">
                <IconClose className="h-3.5 w-3.5" />
              </span>
            </button>
          )}

          <div className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            {ex.image && !fotoVisible && (
              <button
                type="button"
                onClick={() => setFotoAbierta(clave)}
                className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] bg-ink-800"
                aria-label="Ver la foto del ejercicio"
              >
                <Image src={ex.image} alt="" fill sizes="44px" className="object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-ink-950/25 text-ink-100">
                  <IconExpand className="h-3.5 w-3.5" />
                </span>
              </button>
            )}
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setFicha(ex.exerciseId)}
                className="block text-left font-semibold hover:text-lime-accent"
                title="Ver la ficha sin salir del entrenamiento"
              >
                {ex.name}
              </button>
              <div className="text-xs capitalize text-ink-400">{ex.muscleGroup}</div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <label className="flex items-center gap-1 text-xs text-ink-400">
                desc.
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={`Segundos de descanso de ${ex.name}`}
                  value={ex.restSec || ""}
                  placeholder="0"
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    mutate((draft) => {
                      draft[exIdx].restSec = clamp(e.target.value, 900);
                      return draft;
                    })
                  }
                  className="w-14 rounded-lg border border-ink-700 bg-ink-900 px-1.5 py-1 text-center text-xs"
                />
                s
              </label>
              <button
                onClick={() => removeExercise(exIdx)}
                className="rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-red-300"
                aria-label="Quitar ejercicio"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </div>
          </div>

          {ex.suggestion && (
            <p className="rounded-xl border border-lime-accent/20 bg-lime-accent/5 px-3 py-2 text-xs text-lime-accent/90">
              {ex.suggestion}
            </p>
          )}

          {(note || video) && (
            <p className="text-xs text-ink-300">
              {note}{" "}
              {video && <VideoLink url={video} />}
            </p>
          )}

          <div className="space-y-1.5">
            <div className="grid grid-cols-[28px_64px_1fr_1fr_44px] sm:grid-cols-[28px_84px_1fr_1fr_52px_44px] items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
              <span>#</span>
              <span>última vez</span>
              <span className="text-center">kg</span>
              <span className="text-center">reps</span>
              <span className="hidden text-center sm:block">rpe</span>
              <span />
            </div>

            {ex.sets.map((set, setIdx) => (
              <div
                key={setIdx}
                onFocus={(e) => e.target instanceof HTMLInputElement && setPosition({ ex: exIdx, set: setIdx })}
                className={cx(
                  "grid grid-cols-[28px_64px_1fr_1fr_44px] sm:grid-cols-[28px_84px_1fr_1fr_52px_44px] items-center gap-2 rounded-xl px-1 py-1",
                  set.done && "bg-lime-accent/10",
                  position?.ex === exIdx && position.set === setIdx && "ring-1 ring-lime-accent/60",
                )}
              >
                <button
                  onClick={() =>
                    mutate((draft) => {
                      draft[exIdx].sets[setIdx].warmup = !draft[exIdx].sets[setIdx].warmup;
                      return draft;
                    })
                  }
                  className={cx(
                    "h-8 rounded-lg text-xs font-bold",
                    set.warmup ? "bg-orange-500/20 text-orange-300" : "text-ink-400",
                  )}
                  title={set.warmup ? "Serie de calentamiento" : "Serie efectiva"}
                >
                  {set.warmup ? "W" : setIdx + 1}
                </button>

                <span className="whitespace-nowrap text-xs tabular-nums text-ink-400">
                  {previousSet(history[ex.exerciseId]?.[ex.sets.slice(0, setIdx).filter((s) => !s.warmup).length], set.warmup)}
                </span>

                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  aria-label={`Kilos, serie ${setIdx + 1} de ${ex.name}`}
                  onFocus={(e) => e.target.select()}
                  value={set.weight || ""}
                  placeholder="0"
                  onChange={(e) => updateSet(exIdx, setIdx, { weight: clamp(e.target.value, 2000) })}
                  className="h-11 w-full rounded-lg border border-ink-700 bg-ink-900 px-1 text-center text-base font-semibold tabular-nums"
                />

                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={`Repeticiones, serie ${setIdx + 1} de ${ex.name}`}
                  onFocus={(e) => e.target.select()}
                  value={set.reps || ""}
                  placeholder="0"
                  onChange={(e) => updateSet(exIdx, setIdx, { reps: clamp(e.target.value, 1000) })}
                  className="h-11 w-full rounded-lg border border-ink-700 bg-ink-900 px-1 text-center text-base font-semibold tabular-nums"
                />

                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={10}
                  value={set.rpe ?? ""}
                  placeholder="—"
                  onChange={(e) => updateSet(exIdx, setIdx, { rpe: clamp(e.target.value, 10) || null })}
                  className="hidden h-11 w-full rounded-lg border border-ink-700 bg-ink-900 px-1 text-center text-sm sm:block"
                />

                <div className="flex items-center justify-end gap-0.5">
                  <button
                    onClick={() => toggleDone(exIdx, setIdx)}
                    className={cx(
                      "flex h-11 w-11 items-center justify-center rounded-lg border transition-colors",
                      set.done
                        ? "border-lime-accent bg-lime-accent text-ink-950"
                        : "border-ink-700 bg-ink-900 text-ink-400",
                    )}
                    aria-label={`Serie ${setIdx + 1} de ${ex.name} hecha`}
                    aria-pressed={set.done}
                  >
                    <IconCheck className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={() => addSet(exIdx)} className="btn-ghost flex-1 py-2 text-xs">
              <IconPlus className="h-4 w-4" />
              Serie
            </button>
            <button onClick={() => restNow(exIdx)} className="btn-ghost flex-1 py-2 text-xs">
              Descansar
            </button>
            {ex.sets.length > 0 && (
              <button onClick={() => removeSet(exIdx, ex.sets.length - 1)} className="btn-ghost px-3 py-2 text-xs">
                Quitar última
              </button>
            )}
          </div>
          {ex.block && exercises.some((e, i) => i !== exIdx && e.block === ex.block) && (
            <button onClick={() => takeOutOfCircuit(exIdx)} className="btn-ghost w-full py-2 text-xs">
              Sacar del circuito
            </button>
          )}
          </div>
        </div>
        </div>
        );
      })}

      <button onClick={() => setPicker(true)} className="btn-ghost w-full py-3">
        <IconPlus className="h-5 w-5" />
        Añadir ejercicio
      </button>

      <div className="card">
        <label className="label" htmlFor="notas">
          Notas de la sesión
        </label>
        <textarea
          id="notas"
          rows={3}
          value={notes}
          onChange={(e) => {
            dirty.current = true;
            setNotes(e.target.value);
          }}
          placeholder="Sensaciones, molestias, ajustes…"
          className="input resize-y"
        />
      </div>

      <button onClick={() => discard()} className="btn-danger w-full">
        Descartar entrenamiento
      </button>
      </div>
      </div>

      {/* Hueco para que el reloj flotante no tape el final. */}
      {rest && <div className="h-32 lg:hidden" />}

      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={addExercise} />

      <ExerciseSheet exerciseId={ficha} onClose={() => setFicha(null)} />
    </div>
  );
}
