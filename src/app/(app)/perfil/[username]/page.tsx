import Link from "next/link";
import { Avatar } from "@/infrastructure/ui/social/avatar";
import { FeedList } from "@/infrastructure/ui/social/feed-list";
import { FollowButton } from "@/infrastructure/ui/social/follow-button";
import { orNotFound, requireProfilePage } from "@/infrastructure/ui/social/page-data";
import { ProfileMenu, RequestActions } from "@/infrastructure/ui/social/people-actions";
import { PeopleTabs } from "@/infrastructure/ui/social/tabs";

export const dynamic = "force-dynamic";

export default async function PerfilPage({ params }: { params: Promise<{ username: string }> }) {
  const { uid, profile: me, unread, social } = await requireProfilePage();
  const { username } = await params;
  const p = await orNotFound(social.getProfile.execute(uid, username));
  const feed = await social.feed.ofPerson(uid, p.username, null);

  const counts = [
    { label: p.workouts === 1 ? "entreno" : "entrenos", n: p.workouts, href: null },
    { label: p.followers === 1 ? "seguidor" : "seguidores", n: p.followers, href: `/perfil/${p.username}/seguidores` },
    { label: "siguiendo", n: p.following, href: `/perfil/${p.username}/siguiendo` },
  ];

  return (
    <div className="space-y-5">
      <PeopleTabs username={me.username} unread={unread} />
      <div className="max-w-xl space-y-4">
        <div className="flex items-center gap-4">
          <Avatar name={p.name} large />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold">{p.name}</h1>
            <div className="text-sm text-ink-400">
              @{p.username}
              {p.isPrivate && " · privado"}
              {p.followsYou && " · te sigue"}
            </div>
          </div>
          {p.isSelf ? (
            <Link href="/ajustes/perfil" className="btn-ghost shrink-0">Editar</Link>
          ) : (
            <FollowButton key={p.follow} username={p.username} initial={p.follow} isPrivate={p.isPrivate} />
          )}
        </div>
        {p.bio && <p className="whitespace-pre-wrap break-words text-sm text-ink-300">{p.bio}</p>}

        {p.requestsYou && (
          <div className="card flex flex-wrap items-center justify-between gap-3 text-sm">
            Quiere seguirte
            <RequestActions username={p.username} />
          </div>
        )}

        <div className="flex gap-6 text-sm">
          {counts.map(({ label, n, href }) => {
            const body = <><span className="font-bold tabular-nums">{n}</span> <span className="text-ink-400">{label}</span></>;
            if (!p.canSee) return label.startsWith("entreno") ? null : <span key={label}>{body}</span>;
            return href ? <Link key={label} href={href} className="hover:underline">{body}</Link> : <span key={label}>{body}</span>;
          })}
        </div>

        {!p.canSee ? (
          <p className="card text-sm text-ink-300">Este perfil es privado. Verás sus entrenos cuando acepte tu solicitud.</p>
        ) : feed.items.length === 0 ? (
          <p className="card text-sm text-ink-400">Todavía no hay entrenos.</p>
        ) : (
          <FeedList key={`${p.username}-${feed.items[0].id}`} first={feed} person={p.username} />
        )}

        {!p.isSelf && <ProfileMenu username={p.username} followsYou={p.followsYou} />}
      </div>
    </div>
  );
}
