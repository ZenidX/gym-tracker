import { requireUserPage } from "@/lib/auth";
import { MobileHeader, Sidebar, TabBar } from "@/components/nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage();

  return (
    <div className="flex min-h-dvh">
      <Sidebar userName={user.name} isAdmin={user.role === "admin"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader userName={user.name} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-8">{children}</main>
        <TabBar />
      </div>
    </div>
  );
}
