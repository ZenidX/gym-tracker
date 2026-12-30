import { redirect } from "next/navigation";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { CoachChat } from "@/infrastructure/ui/coach-chat";

export const dynamic = "force-dynamic";

export default async function EntrenadorPage() {
  const user = await requireUserPage();
  // Cada turno consume la suscripción de Claude Code del dueño de la instancia.
  if (user.role !== "admin") redirect("/");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Entrenador</h1>
        <p className="text-sm text-ink-400">Claude, con tu historial delante.</p>
      </div>
      <CoachChat />
    </div>
  );
}
