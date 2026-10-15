import { requireUserPage } from "@/lib/auth";
import { BodyView } from "@/components/body-view";

export const dynamic = "force-dynamic";

export default async function CuerpoPage() {
  await requireUserPage();
  return <BodyView />;
}
