import Link from "next/link";
import { requireUserPage } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { Exercise, Workout } from "@/lib/models";
import { LogoutButton } from "@/components/logout-button";
import { SettingsForm } from "@/components/settings-form";
import { IconChevron, IconShield, IconSpark } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function AjustesPage() {
  const user = await requireUserPage();
  await dbConnect();

  const [customExercises, totalWorkouts] = await Promise.all([
    Exercise.find({ userId: user._id }).sort({ name: 1 }).lean(),
    Workout.countDocuments({ userId: user._id, status: "finalizado" }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Ajustes</h1>

      {user.role === "admin" && (
        <Link href="/entrenador" className="card flex items-center justify-between gap-3 hover:border-ink-600">
          <div className="flex items-center gap-3">
            <IconSpark className="h-5 w-5 text-lime-accent" />
            <div>
              <div className="font-medium">Entrenador</div>
              <div className="text-sm text-ink-400">Claude, con tu historial delante.</div>
            </div>
          </div>
          <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
        </Link>
      )}

      {user.role === "admin" && (
        <Link href="/admin" className="card flex items-center justify-between gap-3 hover:border-ink-600">
          <div className="flex items-center gap-3">
            <IconShield className="h-5 w-5 text-lime-accent" />
            <div>
              <div className="font-medium">Administración</div>
              <div className="text-sm text-ink-400">Usuarios, actividad y roles.</div>
            </div>
          </div>
          <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
        </Link>
      )}

      <Link href="/ejercicios" className="card flex items-center justify-between gap-3 hover:border-ink-600">
        <div>
          <div className="font-medium">Ejercicios</div>
          <div className="text-sm text-ink-400">Catálogo con fotos e instrucciones.</div>
        </div>
        <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
      </Link>

      <Link href="/ajustes/importar" className="card flex items-center justify-between gap-3 hover:border-ink-600">
        <div>
          <div className="font-medium">Importar desde Hevy</div>
          <div className="text-sm text-ink-400">Trae tu historial y reconstruye tus rutinas desde el CSV.</div>
        </div>
        <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
      </Link>

      <SettingsForm
        initial={{ name: user.name, email: user.email, heightCm: user.heightCm ?? null }}
        customExercises={customExercises.map((e) => ({
          id: String(e._id),
          name: e.name,
          muscleGroup: e.muscleGroup,
        }))}
        totalWorkouts={totalWorkouts}
      />

      <LogoutButton />
    </div>
  );
}
