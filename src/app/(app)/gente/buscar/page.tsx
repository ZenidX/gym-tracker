import Form from "next/form";
import { PersonList } from "@/infrastructure/ui/social/person-list";
import { requireProfilePage } from "@/infrastructure/ui/social/page-data";
import { PeopleTabs } from "@/infrastructure/ui/social/tabs";

export const dynamic = "force-dynamic";

export default async function BuscarPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { uid, profile, unread, social } = await requireProfilePage();
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const people = await social.people.search(uid, query);

  return (
    <div className="space-y-5">
      <PeopleTabs username={profile.username} unread={unread} />
      <div className="max-w-xl space-y-4">
        <Form action="/gente/buscar" className="flex gap-2">
          <input name="q" type="search" defaultValue={query} aria-label="Usuario o nombre" placeholder="Usuario o nombre" className="input" />
          <button type="submit" className="btn-primary shrink-0">Buscar</button>
        </Form>
        {!query && <h2 className="text-sm font-semibold text-ink-400">Perfiles públicos</h2>}
        <PersonList
          key={query}
          people={people}
          empty={query ? "No hay nadie con ese nombre." : "Aún no hay perfiles públicos. Busca a alguien por su usuario."}
        />
      </div>
    </div>
  );
}
