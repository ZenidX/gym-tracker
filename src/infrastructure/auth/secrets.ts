import { createHash, randomBytes } from "node:crypto";
import type { SecretsPort } from "@/application/ports/identity/secrets-port";
import { hashPassword, verifyPassword } from "./auth";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export const secrets: SecretsPort = {
  hash: hashPassword,
  verify: verifyPassword,
  digest,
  newToken() {
    const token = randomBytes(32).toString("base64url");
    return { token, digest: digest(token) };
  },
};
