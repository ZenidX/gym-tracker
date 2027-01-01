import Link from "next/link";
import type { PersonDto } from "@/application/use_cases/social/people";
import { Avatar } from "./avatar";
import { FollowButton } from "./follow-button";

export function PersonList({ people, empty, action }: {
  people: PersonDto[];
  empty: string;
  /** Sustituye al botón de seguir. */
  action?: (p: PersonDto) => React.ReactNode;
}) {
  if (people.length === 0) return <p className="card text-sm text-ink-400">{empty}</p>;
  return (
    <ul className="space-y-2">
      {people.map((p) => (
        <li key={p.username} className="card flex items-center justify-between gap-3 p-3">
          <Link href={`/perfil/${p.username}`} className="flex min-w-0 items-center gap-3 hover:underline">
            <Avatar name={p.name} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{p.name}</span>
              <span className="block truncate text-xs text-ink-400">@{p.username}</span>
            </span>
          </Link>
          {action ? action(p) : !p.isSelf && <FollowButton username={p.username} initial={p.follow} isPrivate={p.isPrivate} />}
        </li>
      ))}
    </ul>
  );
}
