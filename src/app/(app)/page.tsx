import { requireUserPage } from "@/lib/auth";
import { container } from "@/ddd/infrastructure/container";
import { TodayView } from "@/components/today-view";
import { startOfWeek } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HoyPage() {
  const user = await requireUserPage();
  const today = await container().training.getToday.execute({
    user_id: String(user._id),
    routine_id: user.activeRoutineId ? String(user.activeRoutineId) : null,
    week_start: startOfWeek(new Date()),
  });

  return <TodayView today={today} />;
}
