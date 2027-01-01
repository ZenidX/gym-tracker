// Use cases del BC social: el perfil propio y la relación con los demás.

import { z } from "zod";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/application/errors";
import type { Notify } from "@/application/ports/notifications/notification-ports";
import type { SocialRepositoryPort } from "@/application/ports/social/social-repository-port";
import { Profile, type ProfileProps } from "@/domain/entities/social/profile";
import { canSeeWorkouts, newFollowStatus, type FollowStatus, type Relation } from "@/domain/services/social/access";

type Deps = { socialRepo: SocialRepositoryPort };

export interface PersonDto {
  username: string;
  name: string;
  isPrivate: boolean;
  isSelf: boolean;
  follow: FollowStatus | null;
}

export interface ProfileDto extends PersonDto {
  bio: string;
  followers: number;
  following: number;
  workouts: number;
  /** Te ha pedido seguirte y no has contestado. */
  requestsYou: boolean;
  followsYou: boolean;
  canSee: boolean;
}

/** Para hacer algo con los demás hay que tener perfil: nadie actúa sin nombre. */
export async function requireProfile(repo: SocialRepositoryPort, userId: string): Promise<Profile> {
  const me = await repo.findProfile(userId);
  if (!me) throw new ForbiddenError("Crea tu perfil antes");
  return me;
}

export async function relationTo(repo: SocialRepositoryPort, viewerId: string, owner: Profile): Promise<Relation> {
  const ownerId = owner.id.value;
  const isSelf = ownerId === viewerId;
  const [blocked, follow] = isSelf
    ? [false, null]
    : await Promise.all([repo.isBlocked(viewerId, ownerId), repo.followStatus(viewerId, ownerId)]);
  return { is_self: isSelf, blocked, is_private: owner.is_private, follow };
}

/** Alguien por su usuario. Un bloqueo se ve igual que un usuario que no existe. */
async function findPerson(repo: SocialRepositoryPort, viewerId: string, username: string) {
  const person = await repo.findProfileByUsername(Profile.normalize(username));
  const relation = person && (await relationTo(repo, viewerId, person));
  if (!person || !relation || relation.blocked) throw new NotFoundError("Persona no encontrada");
  return { person, relation };
}

async function toPeople(repo: SocialRepositoryPort, viewerId: string, profiles: ProfileProps[]): Promise<PersonDto[]> {
  const follows = await repo.followStatuses(viewerId, profiles.map((p) => p.user_id));
  return profiles.map((p) => ({
    username: p.username,
    name: p.name,
    isPrivate: p.is_private,
    isSelf: p.user_id === viewerId,
    follow: follows.get(p.user_id) ?? null,
  }));
}

const ProfileSchema = z.object({
  username: z.string().max(21),
  name: z.string().trim().min(1, "Falta el nombre").max(60),
  bio: z.string().trim().max(160, "La descripción es demasiado larga").default(""),
  isPrivate: z.boolean(),
});

export class SaveProfileUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(userId: string, input: unknown): Promise<{ username: string }> {
    const parsed = ProfileSchema.safeParse(input);
    if (!parsed.success) throw new ValidationError(parsed.error.issues[0].message);
    const { username, name, bio, isPrivate } = parsed.data;

    let profile: Profile;
    try {
      profile = Profile.create({ user_id: userId, username, name, bio, is_private: isPrivate });
    } catch (err) {
      throw new ValidationError((err as Error).message);
    }
    if (!(await this.deps.socialRepo.saveProfile(profile))) throw new ConflictError("Ese usuario ya está cogido");
    // Al abrir el perfil, las solicitudes que esperaban dejan de tener sentido.
    if (!isPrivate) await this.deps.socialRepo.acceptAllFollows(userId);
    return { username: profile.username };
  }
}

export class GetOwnProfileUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(userId: string): Promise<{ username: string; name: string; bio: string; isPrivate: boolean } | null> {
    const p = await this.deps.socialRepo.findProfile(userId);
    return p && { username: p.username, name: p.name, bio: p.bio, isPrivate: p.is_private };
  }
}

export class SuggestUsernameUseCase {
  constructor(private readonly deps: Deps) {}

  /** Un usuario libre parecido al nombre; vacío si hay demasiados iguales. */
  async execute(name: string): Promise<string> {
    for (let attempt = 1; attempt <= 20; attempt++) {
      const username = Profile.suggest(name, attempt);
      if (!(await this.deps.socialRepo.findProfileByUsername(username))) return username;
    }
    return "";
  }
}

export class LeaveSocialUseCase {
  constructor(private readonly deps: Deps) {}

  execute(userId: string): Promise<void> {
    return this.deps.socialRepo.leave(userId);
  }
}

export class GetProfileUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(viewerId: string, username: string): Promise<ProfileDto & { userId: string }> {
    const repo = this.deps.socialRepo;
    await requireProfile(repo, viewerId);
    const { person, relation } = await findPerson(repo, viewerId, username);
    const id = person.id.value;
    const canSee = canSeeWorkouts(relation);
    const [followers, following, workouts, back] = await Promise.all([
      repo.followers(id, "aceptado"),
      repo.following(id),
      canSee ? repo.countWorkouts(id, viewerId) : 0,
      relation.is_self ? null : repo.followStatus(id, viewerId),
    ]);
    return {
      userId: id,
      username: person.username,
      name: person.name,
      bio: person.bio,
      isPrivate: person.is_private,
      isSelf: relation.is_self,
      follow: relation.follow,
      followers: followers.length,
      following: following.length,
      workouts,
      requestsYou: back === "pendiente",
      followsYou: back === "aceptado",
      canSee,
    };
  }
}

export class ListPeopleUseCase {
  constructor(private readonly deps: Deps) {}

  async search(viewerId: string, query: string): Promise<PersonDto[]> {
    await requireProfile(this.deps.socialRepo, viewerId);
    const found = await this.deps.socialRepo.searchProfiles(viewerId, query.trim().replace(/^@/, "").slice(0, 60), 30);
    return toPeople(this.deps.socialRepo, viewerId, found);
  }

  /** Seguidores o seguidos. Solo si puedes ver sus entrenos. */
  async connections(viewerId: string, username: string, list: "seguidores" | "siguiendo"): Promise<PersonDto[]> {
    const repo = this.deps.socialRepo;
    await requireProfile(repo, viewerId);
    const { person, relation } = await findPerson(repo, viewerId, username);
    if (!canSeeWorkouts(relation)) throw new ForbiddenError("Este perfil es privado");
    const id = person.id.value;
    return this.byIds(viewerId, await (list === "seguidores" ? repo.followers(id, "aceptado") : repo.following(id)));
  }

  async requests(viewerId: string): Promise<PersonDto[]> {
    return this.byIds(viewerId, await this.deps.socialRepo.followers(viewerId, "pendiente"));
  }

  async blocked(viewerId: string): Promise<PersonDto[]> {
    return this.byIds(viewerId, await this.deps.socialRepo.blockedBy(viewerId));
  }

  private async byIds(viewerId: string, ids: string[]): Promise<PersonDto[]> {
    return toPeople(this.deps.socialRepo, viewerId, [...(await this.deps.socialRepo.profilesOf(ids)).values()]);
  }
}

export class FollowUseCase {
  constructor(private readonly deps: Deps & { notify: Notify }) {}

  async follow(userId: string, username: string): Promise<{ follow: FollowStatus }> {
    const repo = this.deps.socialRepo;
    const me = await requireProfile(repo, userId);
    const { person, relation } = await findPerson(repo, userId, username);
    if (relation.is_self) throw new ValidationError("No puedes seguirte a ti");
    const follow = relation.follow ?? newFollowStatus(person.is_private);
    if (!relation.follow) {
      await repo.addFollow(userId, person.id.value, follow);
      this.deps.notify(person.id.value, {
        title: me.name,
        body: follow === "pendiente" ? "Quiere seguirte" : "Ha empezado a seguirte",
        url: "/gente/actividad",
        tag: `follow:${me.username}`,
        ttlSec: 86_400,
      });
    }
    return { follow };
  }

  async unfollow(userId: string, username: string): Promise<void> {
    const { person } = await findPerson(this.deps.socialRepo, userId, username);
    await this.deps.socialRepo.removeFollow(userId, person.id.value);
  }

  async accept(userId: string, username: string): Promise<void> {
    const { person } = await findPerson(this.deps.socialRepo, userId, username);
    if (!(await this.deps.socialRepo.acceptFollow(person.id.value, userId))) throw new NotFoundError("Solicitud no encontrada");
    const me = await requireProfile(this.deps.socialRepo, userId);
    this.deps.notify(person.id.value, {
      title: me.name,
      body: "Ya puedes ver sus entrenos",
      url: `/perfil/${me.username}`,
      tag: `accept:${me.username}`,
      ttlSec: 86_400,
    });
  }

  /** Rechaza una solicitud o deja de tener a alguien como seguidor. */
  async removeFollower(userId: string, username: string): Promise<void> {
    const { person } = await findPerson(this.deps.socialRepo, userId, username);
    await this.deps.socialRepo.removeFollow(person.id.value, userId);
  }
}

export class BlockUseCase {
  constructor(private readonly deps: Deps) {}

  async block(userId: string, username: string): Promise<void> {
    await requireProfile(this.deps.socialRepo, userId);
    const { person, relation } = await findPerson(this.deps.socialRepo, userId, username);
    if (relation.is_self) throw new ValidationError("No puedes bloquearte a ti");
    await this.deps.socialRepo.block(userId, person.id.value);
  }

  async unblock(userId: string, username: string): Promise<void> {
    const person = await this.deps.socialRepo.findProfileByUsername(Profile.normalize(username));
    if (person) await this.deps.socialRepo.unblock(userId, person.id.value);
  }
}
