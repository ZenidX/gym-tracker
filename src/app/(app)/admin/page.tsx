import { requireAdminPage } from "@/infrastructure/auth/auth";
import { AdminUsers } from "@/infrastructure/ui/admin-users";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireAdminPage();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Administración</h1>
        <p className="text-sm text-ink-400">Usuarios de gym.zenidx.com y su actividad.</p>
      </div>
      <AdminUsers selfId={String(admin._id)} />
    </div>
  );
}
