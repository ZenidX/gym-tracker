export interface SecretsPort {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
  /** Token aleatorio de un solo uso y su huella; solo se guarda la huella. */
  newToken(): { token: string; digest: string };
  digest(token: string): string;
}
