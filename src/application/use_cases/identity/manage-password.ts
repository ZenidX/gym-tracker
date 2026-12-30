import { z } from "zod";
import { ForbiddenError, NotFoundError, ValidationError } from "@/application/errors";
import type { AccountRepositoryPort } from "@/application/ports/identity/account-repository-port";
import type { SecretsPort } from "@/application/ports/identity/secrets-port";

/** bcrypt ignora lo que pase de 72 bytes: mejor decirlo que recortar en silencio. */
export const PasswordSchema = z
  .string()
  .min(8, "La contraseña necesita al menos 8 caracteres")
  .refine((p) => new TextEncoder().encode(p).length <= 72, "La contraseña es demasiado larga");

const RESET_HOURS = 24;

type Deps = { accountRepo: AccountRepositoryPort; secrets: SecretsPort };

function checked(password: string): string {
  const parsed = PasswordSchema.safeParse(password);
  if (!parsed.success) throw new ValidationError(parsed.error.issues[0].message);
  return parsed.data;
}

/** Comprueba la contraseña de quien ya ha entrado, antes de algo delicado. */
async function confirmIdentity({ accountRepo, secrets }: Deps, userId: string, password: string) {
  const hash = await accountRepo.passwordHashOf(userId);
  if (!hash || !(await secrets.verify(password, hash))) throw new ForbiddenError("La contraseña actual no es correcta");
}

export class ChangePasswordUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(input: { user_id: string; current: string; next: string }): Promise<void> {
    const next = checked(input.next);
    await confirmIdentity(this.deps, input.user_id, input.current);
    await this.deps.accountRepo.setPassword(input.user_id, await this.deps.secrets.hash(next), new Date());
  }
}

/** Enlace de un solo uso para quien ha olvidado la contraseña. */
export class IssuePasswordResetUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(input: { user_id: string }): Promise<{ token: string }> {
    const { token, digest } = this.deps.secrets.newToken();
    const expires = new Date(Date.now() + RESET_HOURS * 3_600_000);
    if (!(await this.deps.accountRepo.saveResetToken(input.user_id, digest, expires))) {
      throw new NotFoundError("Usuario no encontrado");
    }
    return { token };
  }
}

export class ResetPasswordUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(input: { token: string; next: string }): Promise<void> {
    const next = checked(input.next);
    const userId = await this.deps.accountRepo.findByResetToken(this.deps.secrets.digest(input.token), new Date());
    if (!userId) throw new ForbiddenError("El enlace no vale o ha caducado. Pide uno nuevo.");
    await this.deps.accountRepo.setPassword(userId, await this.deps.secrets.hash(next), new Date());
  }
}

export class DeleteAccountUseCase {
  constructor(private readonly deps: Deps) {}

  async execute(input: { user_id: string; password: string }): Promise<void> {
    await confirmIdentity(this.deps, input.user_id, input.password);
    if (await this.deps.accountRepo.isLastAdmin(input.user_id)) {
      throw new ForbiddenError("Eres el único administrador: nombra a otro antes de borrar tu cuenta");
    }
    await this.deps.accountRepo.deleteWithData(input.user_id);
  }
}
