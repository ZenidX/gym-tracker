import Link from "next/link";
import { requireUserPage } from "@/infrastructure/auth/auth";
import { dbConnect } from "@/infrastructure/persistence/mongoose/db";
import { Exercise, Workout } from "@/infrastructure/persistence/mongoose/models";
import { container } from "@/infrastructure/container";
import { LogoutButton } from "@/infrastructure/ui/logout-button";
import { AccountSecurity } from "@/infrastructure/ui/account-security";
import { PushSettings } from "@/infrastructure/ui/push-settings";
import { SettingsForm } from "@/infrastructure/ui/settings-form";
import { IconChevron, IconShield, IconSpark } from "@/infrastructure/ui/icons";

export const dynamic = "force-dynamic";

export default async function AjustesPage() {
  const user = await requireUserPage();
  await dbConnect();

  const [customExercises, totalWorkouts, profile] = await Promise.all([
    Exercise.find({ userId: user._id }).sort({ name: 1 }).lean(),
    Workout.countDocuments({ userId: user._id, status: "finalizado" }),
    container().social.getOwnProfile.execute(String(user._id)),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Ajustes</h1>
        <LogoutButton />
      </div>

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

      <Link href={profile ? "/ajustes/perfil" : "/gente"} className="card flex items-center justify-between gap-3 hover:border-ink-600">
        <div>
          <div className="font-medium">Perfil y privacidad</div>
          <div className="text-sm text-ink-400">
            {!profile ? "Sin perfil: nadie ve tus entrenos." : profile.isPrivate ? "Privado: te ve quien aceptes." : "Público: te ve cualquiera con cuenta."}
          </div>
        </div>
        <IconChevron className="h-5 w-5 shrink-0 text-ink-400" />
      </Link>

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

      <PushSettings />

      <SettingsForm
        initial={{ name: user.name, email: user.email, heightCm: user.heightCm ?? null }}
        customExercises={customExercises.map((e) => ({
          id: String(e._id),
          name: e.name,
          muscleGroup: e.muscleGroup,
        }))}
        totalWorkouts={totalWorkouts}
      />

      <AccountSecurity />

      <Link href="/privacidad" className="block text-center text-xs text-ink-400 hover:underline">
        Privacidad
      </Link>
    </div>
  );
}
