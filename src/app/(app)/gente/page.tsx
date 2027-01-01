import Link from "next/link";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { FeedList } from "@/infrastructure/ui/social/feed-list";
import { ProfileForm } from "@/infrastructure/ui/social/profile-form";
import { PeopleTabs } from "@/infrastructure/ui/social/tabs";

export const dynamic = "force-dynamic";

export default async function GentePage() {
  const user = await requireUserPage();
  const uid = String(user._id);
  const { social } = container();
  const profile = await social.getOwnProfile.execute(uid);

  if (!profile) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gente</h1>
          <p className="mt-1 text-sm text-ink-400">Elige con qué nombre te encuentran y quién ve tus entrenos. Tu cuenta es la misma: sigues entrando con tu email.</p>
        </div>
        <ProfileForm isNew initial={{ username: await social.suggestUsername.execute(user.name), name: user.name, bio: "", isPrivate: true }} />
      </div>
    );
  }

  const [feed, unread] = await Promise.all([social.feed.home(uid, null), social.activity.unread(uid)]);
  const alone = feed.items.every((w) => w.isOwn);

  return (
    <div className="space-y-5">
      <PeopleTabs username={profile.username} unread={unread} />
      {alone && (
        <p className="card max-w-xl text-sm text-ink-300">
          Aquí saldrán los entrenos de la gente que sigas.{" "}
          <Link href="/gente/buscar" className="font-medium text-lime-accent hover:underline">Buscar gente</Link>
        </p>
      )}
      {/* La clave remonta la lista si hay un entreno nuevo arriba. */}
      <FeedList key={feed.items[0]?.id} first={feed} />
    </div>
  );
}
