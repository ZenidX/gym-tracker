import { requireUserPage } from "@/infrastructure/auth/auth";
import { ProgressTabs } from "@/infrastructure/ui/progress-tabs";
import { ProgressView } from "@/infrastructure/ui/progress-view";

export const dynamic = "force-dynamic";

export default async function ProgresoPage() {
  await requireUserPage();
  return (
    <>
      <ProgressTabs />
      <ProgressView />
    </>
  );
}
