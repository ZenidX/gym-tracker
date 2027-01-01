// Puerto del BC social: perfiles, quién sigue a quién, y reacciones. Los
// entrenos se leen ya recortados a lo que se comparte.

import type { Profile, ProfileProps } from "@/domain/entities/social/profile";
import type { FollowStatus } from "@/domain/services/social/access";

export interface SharedExercise {
  exercise_id: string;
  name: string;
  block: string;
  rest_sec: number;
  /** Solo series hechas. */
  sets: { reps: number; weight: number; warmup: boolean; duration_sec: number | null; distance_km: number | null }[];
}

/** Lo que otra persona puede llegar a ver. Notas y RPE se quedan fuera a propósito. */
export interface SharedWorkout {
  id: string;
  owner_id: string;
  title: string;
  date: Date;
  duration_sec: number;
  total_volume: number;
  total_sets: number;
  hidden: boolean;
  exercises: SharedExercise[];
}

export interface Reactions {
  likes: number;
  liked: boolean;
  comments: number;
}

export interface StoredComment {
  id: string;
  workout_id: string;
  owner_id: string;
  user_id: string;
  text: string;
  at: Date;
}

export interface ActivityEvent {
  kind: "like" | "comment" | "follow";
  user_id: string;
  workout_id: string | null;
  text: string;
  at: Date;
}

export interface SocialRepositoryPort {
  findProfile(userId: string): Promise<Profile | null>;
  findProfileByUsername(username: string): Promise<Profile | null>;
  profilesOf(userIds: string[]): Promise<Map<string, ProfileProps>>;
  /** Falso si el usuario ya lo tiene otra persona. */
  saveProfile(profile: Profile): Promise<boolean>;
  /** Por usuario o nombre; sin texto, perfiles abiertos recientes. */
  searchProfiles(viewerId: string, query: string, limit: number): Promise<ProfileProps[]>;
  /** Borra perfil, seguidores, reacciones y bloqueos. Los entrenos no se tocan. */
  leave(userId: string): Promise<void>;

  followStatus(followerId: string, followedId: string): Promise<FollowStatus | null>;
  followStatuses(followerId: string, followedIds: string[]): Promise<Map<string, FollowStatus>>;
  /** No pisa lo que ya hubiera: repetir un seguir no cambia nada. */
  addFollow(followerId: string, followedId: string, status: FollowStatus): Promise<void>;
  /** Falso si no había solicitud pendiente. */
  acceptFollow(followerId: string, followedId: string): Promise<boolean>;
  acceptAllFollows(followedId: string): Promise<void>;
  removeFollow(followerId: string, followedId: string): Promise<void>;
  followers(userId: string, status: FollowStatus): Promise<string[]>;
  following(userId: string): Promise<string[]>;

  isBlocked(a: string, b: string): Promise<boolean>;
  /** Bloquear también rompe el seguimiento y borra lo que cada cual dejó en lo del otro. */
  block(userId: string, blockedId: string): Promise<void>;
  unblock(userId: string, blockedId: string): Promise<void>;
  blockedBy(userId: string): Promise<string[]>;

  findWorkout(workoutId: string): Promise<SharedWorkout | null>;
  listWorkouts(input: { owner_ids: string[]; viewer_id: string; before: Date | null; limit: number }): Promise<SharedWorkout[]>;
  countWorkouts(ownerId: string, viewerId: string): Promise<number>;
  /** Falso si el entreno no es suyo. */
  hideWorkout(workoutId: string, ownerId: string, hidden: boolean): Promise<boolean>;

  reactions(workoutIds: string[], viewerId: string): Promise<Map<string, Reactions>>;
  setLike(workout: { id: string; owner_id: string }, userId: string, liked: boolean): Promise<void>;
  comments(workoutId: string): Promise<StoredComment[]>;
  findComment(id: string): Promise<StoredComment | null>;
  addComment(workout: { id: string; owner_id: string }, userId: string, text: string): Promise<void>;
  deleteComment(id: string): Promise<void>;

  activity(userId: string, limit: number): Promise<ActivityEvent[]>;
  /** Novedades sin ver, más las solicitudes pendientes. */
  unread(userId: string): Promise<number>;
  markActivitySeen(userId: string, at: Date): Promise<void>;

  /** Ese ejercicio, utilizable por `userId`: si es propio de otra persona, se le crea una copia. */
  exerciseFor(exerciseId: string, userId: string): Promise<string | null>;
}
