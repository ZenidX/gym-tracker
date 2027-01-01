import { notFound, redirect } from "next/navigation";
import { ForbiddenError, NotFoundError } from "@/application/errors";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";

/** Páginas de gente: sin perfil, primero se crea. */
export async function requireProfilePage() {
  const user = await requireUserPage();
  const uid = String(user._id);
  const { social } = container();
  const [profile, unread] = await Promise.all([social.getOwnProfile.execute(uid), social.activity.unread(uid)]);
  if (!profile) redirect("/gente");
  return { uid, profile, unread, social };
}

/** Lo que no se puede ver da el mismo 404 que lo que no existe. */
export async function orNotFound<T>(load: Promise<T>): Promise<T> {
  try {
    return await load;
  } catch (err) {
    if (err instanceof NotFoundError || err instanceof ForbiddenError) notFound();
    throw err;
  }
}
