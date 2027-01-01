// Quién ve los entrenos de quién. La única regla de privacidad de la parte
// social: todo lo que enseña algo de otra persona pasa por aquí.

export type FollowStatus = "pendiente" | "aceptado";

export interface Relation {
  is_self: boolean;
  /** En cualquiera de los dos sentidos. */
  blocked: boolean;
  is_private: boolean;
  follow: FollowStatus | null;
}

export function canSeeWorkouts(r: Relation): boolean {
  if (r.is_self) return true;
  if (r.blocked) return false;
  return !r.is_private || r.follow === "aceptado";
}

/** Un entreno marcado «solo yo» no lo ve nadie más, ni quien te sigue. */
export function canSeeWorkout(r: Relation, hidden: boolean): boolean {
  return canSeeWorkouts(r) && (r.is_self || !hidden);
}

export function newFollowStatus(isPrivate: boolean): FollowStatus {
  return isPrivate ? "pendiente" : "aceptado";
}
