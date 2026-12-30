import Link from "next/link";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { HevyImport } from "@/infrastructure/ui/hevy-import";

export const dynamic = "force-dynamic";

export default async function ImportarPage() {
  await requireUserPage();

  return (
    <div className="space-y-4">
      <Link href="/ajustes" className="text-sm text-ink-400 hover:text-ink-100">
        ← Ajustes
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Importar desde Hevy</h1>
        <p className="text-sm text-ink-400">Tu historial de entrenamientos y, con él, tus rutinas.</p>
      </div>
      <HevyImport />
    </div>
  );
}
