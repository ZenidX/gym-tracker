import { requireUserPage } from "@/lib/auth";
import { ProgressView } from "@/components/progress-view";

export const dynamic = "force-dynamic";

export default async function ProgresoPage() {
  await requireUserPage();
  return <ProgressView />;
}
