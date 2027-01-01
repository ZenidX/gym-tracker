// Profile — la cara pública de una persona (BC social). Sin perfil no se existe
// para los demás: ni sale en búsquedas ni se ve nada suyo.

import { AggregateRoot } from "@/domain/entities/shared/aggregate-root";
import { UserId } from "@/domain/value_objects/shared/ids";

export interface ProfileProps {
  user_id: string;
  username: string;
  name: string;
  bio: string;
  /** Privado: hay que aceptar a quien te sigue para que vea tus entrenos. */
  is_private: boolean;
}

const USERNAME = /^[a-z0-9_]{3,20}$/;

export class Profile extends AggregateRoot<UserId> {
  private constructor(
    id: UserId,
    readonly username: string,
    readonly name: string,
    readonly bio: string,
    readonly is_private: boolean,
  ) {
    super(id);
  }

  static create(props: ProfileProps): Profile {
    const username = Profile.normalize(props.username);
    if (!USERNAME.test(username)) throw new Error("El usuario lleva de 3 a 20 letras, números o _");
    if (!props.name.trim()) throw new Error("Falta el nombre");
    return new Profile(UserId.of(props.user_id), username, props.name.trim(), props.bio.trim(), props.is_private);
  }

  static normalize(username: string): string {
    return username.trim().replace(/^@/, "").toLowerCase();
  }

  /** Propuesta a partir del nombre: «Xavi Lara» → xavilara, xavilara2… */
  static suggest(name: string, attempt = 1): string {
    const plain = name.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
    const base = plain.length >= 3 ? plain : `gym${plain}`;
    const suffix = attempt > 1 ? String(attempt) : "";
    return base.slice(0, 20 - suffix.length) + suffix;
  }

  toProps(): ProfileProps {
    return { user_id: this.id.value, username: this.username, name: this.name, bio: this.bio, is_private: this.is_private };
  }
}
