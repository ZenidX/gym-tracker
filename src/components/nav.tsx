"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cx } from "@/lib/utils";
import { api } from "@/lib/client";
import {
  IconChart,
  IconDumbbell,
  IconGallery,
  IconHistory,
  IconHome,
  IconList,
  IconLogout,
  IconScale,
  IconSettings,
  IconShield,
  IconSpark,
} from "./icons";

type NavItem = { href: string; label: string; Icon: (p: { className?: string }) => React.ReactElement; exact?: boolean };

const ITEMS: NavItem[] = [
  { href: "/", label: "Inicio", Icon: IconHome, exact: true },
  { href: "/entrenar", label: "Entrenar", Icon: IconDumbbell },
  { href: "/rutinas", label: "Rutinas", Icon: IconList },
  { href: "/progreso", label: "Progreso", Icon: IconChart },
  { href: "/cuerpo", label: "Cuerpo", Icon: IconScale },
];

const DESKTOP_EXTRA: NavItem[] = [
  { href: "/ejercicios", label: "Ejercicios", Icon: IconGallery },
  { href: "/historial", label: "Historial", Icon: IconHistory },
  { href: "/ajustes", label: "Ajustes", Icon: IconSettings },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ userName, isAdmin }: { userName: string; isAdmin?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const extra: NavItem[] = isAdmin
    ? [
        { href: "/entrenador", label: "Entrenador", Icon: IconSpark },
        ...DESKTOP_EXTRA,
        { href: "/admin", label: "Administración", Icon: IconShield },
      ]
    : DESKTOP_EXTRA;

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-ink-800 bg-ink-900 px-3 py-5 md:flex">
      <div className="mb-6 px-2">
        <div className="text-lg font-black tracking-tight">
          GYM<span className="text-lime-accent">.</span>
        </div>
        <div className="mt-0.5 truncate text-xs text-ink-400">{userName}</div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {[...ITEMS, ...extra].map(({ href, label, Icon, exact }) => (
          <Link
            key={href}
            href={href}
            className={cx(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              isActive(pathname, href, exact)
                ? "bg-lime-accent/10 text-lime-accent"
                : "text-ink-300 hover:bg-ink-800 hover:text-ink-100",
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        ))}
      </nav>

      <button
        onClick={logout}
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-100"
      >
        <IconLogout className="h-5 w-5" />
        Cerrar sesión
      </button>
    </aside>
  );
}

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-800 bg-ink-900/95 backdrop-blur md:hidden">
      <div className="flex items-stretch justify-around pb-[env(safe-area-inset-bottom)]">
        {ITEMS.map(({ href, label, Icon, exact }) => {
          const active = isActive(pathname, href, exact);
          return (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors",
                active ? "text-lime-accent" : "text-ink-400",
              )}
            >
              <Icon className="h-[22px] w-[22px]" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileHeader({ userName }: { userName: string }) {
  const router = useRouter();

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-800 bg-ink-950/90 px-4 py-3 backdrop-blur md:hidden">
      <Link href="/" className="text-base font-black tracking-tight">
        GYM<span className="text-lime-accent">.</span>
      </Link>
      <div className="flex items-center gap-1">
        <Link href="/ejercicios" className="rounded-lg p-2 text-ink-300 hover:bg-ink-800" aria-label="Ejercicios">
          <IconGallery className="h-5 w-5" />
        </Link>
        <Link href="/historial" className="rounded-lg p-2 text-ink-300 hover:bg-ink-800">
          <IconHistory className="h-5 w-5" />
        </Link>
        <Link href="/ajustes" className="rounded-lg p-2 text-ink-300 hover:bg-ink-800">
          <IconSettings className="h-5 w-5" />
        </Link>
        <button onClick={logout} className="rounded-lg p-2 text-ink-400 hover:bg-ink-800" aria-label="Cerrar sesión">
          <IconLogout className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
