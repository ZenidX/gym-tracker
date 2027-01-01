// Use cases del BC social: ver entrenos de otros, reaccionar y copiarlos.

import { NotFoundError, ValidationError } from "@/application/errors";
import type { Notify } from "@/application/ports/notifications/notification-ports";
import type {
  Reactions,
  SharedWorkout,
  SocialRepositoryPort,
} from "@/application/ports/social/social-repository-port";
import { relationTo, requireProfile } from "@/application/use_cases/social/people";
import type { CreateRoutineUseCase } from "@/application/use_cases/training/save-routine";
import type { Profile, ProfileProps } from "@/domain/entities/social/profile";
import { canSeeWorkout } from "@/domain/services/social/access";

type Deps = { socialRepo: SocialRepositoryPort };

const PAGE = 15;
const MAX_COMMENT = 500;

export interface SharedWorkoutDto {
  id: string;
  title: string;
  date: string;
  durationSec: number;
  totalVolume: number;
  totalSets: number;
  hidden: boolean;
  isOwn: boolean;
  author: { username: string; name: string };
  exercises: {
    name: string;
    block: string;
    sets: { reps: number; weight: number; warmup: boolean; durationSec: number | null; distanceKm: number | null }[];
  }[];
  likes: number;
  liked: boolean;
  comments: number;
}

export interface CommentDto {
  id: string;
  text: string;
  at: string;
  author: { username: string; name: string };
  canDelete: boolean;
}

export interface ActivityDto {
  kind: "like" | "comment" | "follow";
  who: { username: string; name: string };
  workoutId: string | null;
  text: string;
  at: string;
}

export interface FeedPageDto {
  items: SharedWorkoutDto[];
  /** Para pedir la página siguiente; null si no hay más. */
  next: string | null;
}

function toDto(w: SharedWorkout, author: ProfileProps, r: Reactions | undefined, viewerId: string): SharedWorkoutDto {
  return {
    id: w.id,
    title: w.title,
    date: w.date.toISOString(),
    durationSec: w.duration_sec,
    totalVolume: w.total_volume,
    totalSets: w.total_sets,
    hidden: w.hidden,
    isOwn: w.owner_id === viewerId,
    author: { username: author.username, name: author.name },
    exercises: w.exercises.map((e) => ({
      name: e.name,
      block: e.block,
      sets: e.sets.map((s) => ({
        reps: s.reps,
        weight: s.weight,
        warmup: s.warmup,
        durationSec: s.duration_sec,
        distanceKm: s.distance_km,
      })),
    })),
    likes: r?.likes ?? 0,
    liked: r?.liked ?? false,
    comments: r?.comments ?? 0,
  };
}

/** El entreno, solo si esta persona puede verlo. Si no, es como si no existiera. */
async function visibleWorkout(repo: SocialRepositoryPort, viewerId: string, workoutId: string) {
  const viewer = await requireProfile(repo, viewerId);
  const workout = await repo.findWorkout(workoutId);
  const owner = workout && (await repo.findProfile(workout.owner_id));
  if (!workout || !owner || !canSeeWorkout(await relationTo(repo, viewerId, owner), workout.hidden)) {
    throw new NotFoundError("Entrenamiento no encontrado");
  }
  return { workout, owner, viewer };
}

export class GetFeedUseCase {
  constructor(private readonly deps: Deps) {}

  /** Lo tuyo y lo de quien sigues. Un seguimiento aceptado ya implica permiso. */
  async home(viewerId: string, before: string | null): Promise<FeedPageDto> {
    await requireProfile(this.deps.socialRepo, viewerId);
    return this.page([viewerId, ...(await this.deps.socialRepo.following(viewerId))], viewerId, before);
  }

  async ofPerson(viewerId: string, username: string, before: string | null): Promise<FeedPageDto> {
    const repo = this.deps.socialRepo;
    await requireProfile(repo, viewerId);
    const person = await repo.findProfileByUsername(username.toLowerCase());
    if (!person || !canSeeWorkout(await relationTo(repo, viewerId, person), false)) return { items: [], next: null };
    return this.page([person.id.value], viewerId, before);
  }

  private async page(ownerIds: string[], viewerId: string, before: string | null): Promise<FeedPageDto> {
    const repo = this.deps.socialRepo;
    const from = before ? new Date(before) : null;
    if (from && Number.isNaN(from.getTime())) throw new ValidationError("Fecha no válida");

    const found = await repo.listWorkouts({ owner_ids: ownerIds, viewer_id: viewerId, before: from, limit: PAGE + 1 });
    const list = found.slice(0, PAGE);
    const [authors, reactions] = await Promise.all([
      repo.profilesOf([...new Set(list.map((w) => w.owner_id))]),
      repo.reactions(list.map((w) => w.id), viewerId),
    ]);
    return {
      items: list.flatMap((w) => {
        const author = authors.get(w.owner_id);
        return author ? [toDto(w, author, reactions.get(w.id), viewerId)] : [];
      }),
      next: found.length > PAGE ? list[PAGE - 1].date.toISOString() : null,
    };
  }
}

export class GetSharedWorkoutUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(viewerId: string, workoutId: string): Promise<{ workout: SharedWorkoutDto; comments: CommentDto[] }> {
    const repo = this.deps.socialRepo;
    const { workout, owner } = await visibleWorkout(repo, viewerId, workoutId);
    const [reactions, comments] = await Promise.all([repo.reactions([workout.id], viewerId), repo.comments(workout.id)]);
    const authors = await repo.profilesOf([...new Set(comments.map((c) => c.user_id))]);
    return {
      workout: toDto(workout, owner.toProps(), reactions.get(workout.id), viewerId),
      comments: comments.flatMap((c) => {
        const author = authors.get(c.user_id);
        if (!author) return [];
        return [{
          id: c.id,
          text: c.text,
          at: c.at.toISOString(),
          author: { username: author.username, name: author.name },
          canDelete: c.user_id === viewerId || workout.owner_id === viewerId,
        }];
      }),
    };
  }
}

export class ReactUseCase {
  constructor(private readonly deps: Deps & { notify: Notify }) {}

  async like(userId: string, workoutId: string, liked: boolean): Promise<void> {
    const { workout, viewer } = await visibleWorkout(this.deps.socialRepo, userId, workoutId);
    await this.deps.socialRepo.setLike(workout, userId, liked);
    if (liked) this.tell(workout, viewer, "like", `Le gusta tu entreno: ${workout.title}`);
  }

  async comment(userId: string, workoutId: string, raw: unknown): Promise<void> {
    const text = typeof raw === "string" ? raw.trim() : "";
    if (!text) throw new ValidationError("Escribe algo");
    if (text.length > MAX_COMMENT) throw new ValidationError(`Como mucho ${MAX_COMMENT} caracteres`);
    const { workout, viewer } = await visibleWorkout(this.deps.socialRepo, userId, workoutId);
    await this.deps.socialRepo.addComment(workout, userId, text);
    this.tell(workout, viewer, "comment", text);
  }

  /** A quien hizo el entreno, salvo que se responda a sí mismo. */
  private tell(workout: SharedWorkout, from: Profile, kind: "like" | "comment", body: string): void {
    if (workout.owner_id === from.id.value) return;
    this.deps.notify(workout.owner_id, {
      title: from.name,
      body,
      url: `/entreno/${workout.id}`,
      tag: `${kind}:${workout.id}:${from.username}`,
      ttlSec: 86_400,
    });
  }

  /** Lo borra quien lo escribió o el dueño del entreno. */
  async deleteComment(userId: string, commentId: string): Promise<void> {
    const c = await this.deps.socialRepo.findComment(commentId);
    if (!c || (c.user_id !== userId && c.owner_id !== userId)) throw new NotFoundError("Comentario no encontrado");
    await this.deps.socialRepo.deleteComment(commentId);
  }
}

export class HideWorkoutUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(userId: string, workoutId: string, hidden: boolean): Promise<void> {
    if (!(await this.deps.socialRepo.hideWorkout(workoutId, userId, hidden))) {
      throw new NotFoundError("Entrenamiento no encontrado");
    }
  }
}

/** Convierte lo que hizo otra persona en un plan propio. Los kilos no se copian: son suyos. */
export class CopyWorkoutUseCase {
  constructor(private readonly deps: Deps & { createRoutine: CreateRoutineUseCase }) {}

  async execute(userId: string, workoutId: string): Promise<{ id: string }> {
    const { workout, owner } = await visibleWorkout(this.deps.socialRepo, userId, workoutId);
    const exercises = [];
    for (const e of workout.exercises) {
      const reps = e.sets.filter((s) => !s.warmup && s.reps > 0).map((s) => Math.min(100, Math.round(s.reps)));
      const exerciseId = reps.length > 0 ? await this.deps.socialRepo.exerciseFor(e.exercise_id, userId) : null;
      if (!exerciseId) continue;
      exercises.push({
        exerciseId,
        name: e.name,
        targetSets: Math.min(20, reps.length),
        targetRepsMin: Math.max(1, Math.min(...reps)),
        targetRepsMax: Math.max(1, ...reps),
        restSec: Math.min(900, e.rest_sec),
        block: e.block.slice(0, 40),
      });
    }
    if (exercises.length === 0) throw new ValidationError("Este entreno no tiene series que copiar");
    return this.deps.createRoutine.execute({
      user_id: userId,
      name: workout.title.slice(0, 80).padEnd(2, "."),
      description: `Copiado de @${owner.username}`,
      days: [{ name: workout.title.slice(0, 60) || "Día 1", exercises: exercises.slice(0, 40) }],
    });
  }
}

export class GetActivityUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(userId: string): Promise<ActivityDto[]> {
    const repo = this.deps.socialRepo;
    await requireProfile(repo, userId);
    const now = new Date();
    const events = await repo.activity(userId, 40);
    const people = await repo.profilesOf([...new Set(events.map((e) => e.user_id))]);
    await repo.markActivitySeen(userId, now);
    return events.flatMap((e) => {
      const who = people.get(e.user_id);
      return who
        ? [{ kind: e.kind, who: { username: who.username, name: who.name }, workoutId: e.workout_id, text: e.text, at: e.at.toISOString() }]
        : [];
    });
  }

  unread(userId: string): Promise<number> {
    return this.deps.socialRepo.unread(userId);
  }
}
