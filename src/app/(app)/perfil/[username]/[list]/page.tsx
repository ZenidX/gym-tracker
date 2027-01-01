import { notFound } from "next/navigation";
import { BackLink } from "@/infrastructure/ui/back-link";
import { orNotFound, requireProfilePage } from "@/infrastructure/ui/social/page-data";
import { PersonList } from "@/infrastructure/ui/social/person-list";

export const dynamic = "force-dynamic";

export default async function ConexionesPage({ params }: { params: Promise<{ username: string; list: string }> }) {
  const { username, list } = await params;
  if (list !== "seguidores" && list !== "siguiendo") notFound();
  const { uid, social } = await requireProfilePage();
  const people = await orNotFound(social.people.connections(uid, username, list));

  return (
    <div className="max-w-xl space-y-4">
      <BackLink href={`/perfil/${username}`} label={`@${username}`} />
      <h1 className="text-2xl font-bold tracking-tight">{list === "seguidores" ? "Seguidores" : "Siguiendo"}</h1>
      <PersonList people={people} empty="Todavía nadie." />
    </div>
  );
}
