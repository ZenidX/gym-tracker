import { requireUserPage } from "@/lib/auth";
import { BodyView } from "@/components/body-view";
import { ProgressTabs } from "@/components/progress-tabs";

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
