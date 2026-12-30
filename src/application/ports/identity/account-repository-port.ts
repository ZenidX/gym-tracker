// Puerto: la cuenta de una persona y todo lo que cuelga de ella (BC identity).

export interface AccountRepositoryPort {
  passwordHashOf(userId: string): Promise<string | null>;
  /** Cambia la contraseña, anula el enlace de recuperación y cierra las sesiones anteriores a `at`. */
  setPassword(userId: string, hash: string, at: Date): Promise<void>;
  saveResetToken(userId: string, digest: string, expiresAt: Date): Promise<boolean>;
  findByResetToken(digest: string, now: Date): Promise<string | null>;
  activateRoutine(userId: string, routineId: string): Promise<void>;
  isLastAdmin(userId: string): Promise<boolean>;
  /** Todo lo que la app guarda de esa persona, sin secretos. */
  exportData(userId: string): Promise<Record<string, unknown>>;
  /** Borra la cuenta y todos sus datos. Falso si no existía. */
  deleteWithData(userId: string): Promise<boolean>;
}
