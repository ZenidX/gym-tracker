import { ResetForm } from "@/infrastructure/ui/reset-form";

export default function RecuperarPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold tracking-tight">Pon una contraseña nueva</h1>
      <ResetForm />
    </div>
  );
}
