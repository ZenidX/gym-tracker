import Link from "next/link";
import { formatDateTime } from "@/infrastructure/ui/format";
import { Avatar } from "@/infrastructure/ui/social/avatar";
import { requireProfilePage } from "@/infrastructure/ui/social/page-data";
import { RequestActions } from "@/infrastructure/ui/social/people-actions";
import { PersonList } from "@/infrastructure/ui/social/person-list";
import { PeopleTabs } from "@/infrastructure/ui/social/tabs";

export const dynamic = "force-dynamic";

const WHAT = { like: "le gusta tu entreno", comment: "ha comentado", follow: "te sigue" };

export default async function ActividadPage() {
  const { uid, profile, social } = await requireProfilePage();
  const [requests, events] = await Promise.all([social.people.requests(uid), social.activity.execute(uid)]);

  return (
    <div className="space-y-5">
      <PeopleTabs username={profile.username} unread={requests.length} />
      <div className="max-w-xl space-y-6">
        {requests.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-ink-400">Quieren seguirte</h2>
            <PersonList people={requests} empty="" action={(p) => <RequestActions username={p.username} />} />
          </section>
        )}
        {events.length === 0 ? (
          requests.length === 0 && <p className="card text-sm text-ink-400">Aquí verás quién te sigue, te da un me gusta o te comenta.</p>
        ) : (
          <ul className="space-y-2">
            {events.map((e, i) => (
              <li key={i}>
                <Link
                  href={e.workoutId ? `/entreno/${e.workoutId}` : `/perfil/${e.who.username}`}
                  className="card flex items-center gap-3 p-3 hover:border-ink-600"
                >
                  <Avatar name={e.who.name} />
                  <span className="min-w-0 text-sm">
                    <span className="font-semibold">{e.who.name}</span> {WHAT[e.kind]}
                    {e.text && <span className="block truncate text-ink-300">{e.text}</span>}
                    <span className="block text-xs text-ink-400">{formatDateTime(e.at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
