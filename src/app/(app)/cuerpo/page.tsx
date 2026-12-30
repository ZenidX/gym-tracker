import { requireUserPage } from "@/infrastructure/auth/auth";
import { BodyView } from "@/infrastructure/ui/body-view";
import { ProgressTabs } from "@/infrastructure/ui/progress-tabs";

export const dynamic = "force-dynamic";

export default async function CuerpoPage() {
  await requireUserPage();
  return (
    <>
      <ProgressTabs />
      <BodyView />
    </>
  );
}
