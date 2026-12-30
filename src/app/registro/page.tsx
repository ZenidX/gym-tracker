import { RegisterForm } from "@/infrastructure/ui/register-form";

export const dynamic = "force-dynamic";

export default function RegistroPage() {
  const requireCode = Boolean(process.env.SIGNUP_CODE);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-black tracking-tight">
          GYM<span className="text-lime-accent">.</span>
        </h1>
        <p className="mt-2 text-sm text-ink-400">Crea tu cuenta</p>
      </div>
      <RegisterForm requireCode={requireCode} />
    </div>
  );
}
