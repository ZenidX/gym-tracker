import { BackLink } from "@/infrastructure/ui/back-link";
import { requireProfilePage } from "@/infrastructure/ui/social/page-data";
import { UnblockButton } from "@/infrastructure/ui/social/people-actions";
import { PersonList } from "@/infrastructure/ui/social/person-list";
import { ProfileForm } from "@/infrastructure/ui/social/profile-form";

export const dynamic = "force-dynamic";

export default async function EditarPerfilPage() {
  const { uid, profile, social } = await requireProfilePage();
  const blocked = await social.people.blocked(uid);

  return (
    <div className="max-w-xl space-y-5">
      <BackLink href={`/perfil/${profile.username}`} label="Mi perfil" />
      <h1 className="text-2xl font-bold tracking-tight">Mi perfil</h1>
      <ProfileForm isNew={false} initial={profile} />
      {blocked.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Personas bloqueadas</h2>
          <PersonList people={blocked} empty="" action={(p) => <UnblockButton username={p.username} />} />
        </section>
      )}
    </div>
  );
}
