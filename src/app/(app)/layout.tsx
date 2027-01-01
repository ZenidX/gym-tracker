import { requireUserPage } from "@/infrastructure/auth/auth";
import { container } from "@/infrastructure/container";
import { appVersion } from "@/infrastructure/http/version";
import { MobileHeader, Sidebar, TabBar } from "@/infrastructure/ui/nav";
import { PushSync } from "@/infrastructure/ui/push-settings";
import { UpdateNotice } from "@/infrastructure/ui/update-notice";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage();

  const unread = await container().social.activity.unread(String(user._id));

  return (
    <div className="flex min-h-dvh">
      <PushSync />
      <UpdateNotice current={appVersion()} />
      <Sidebar userName={user.name} unread={unread} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-8">{children}</main>
        <TabBar unread={unread} />
      </div>
    </div>
  );
}
