"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/infrastructure/ui/format";
import { IconChart, IconDumbbell, IconList, IconPeople, IconSettings } from "./icons";
import { LogoutButton } from "./logout-button";

type NavItem = {
  href: string;
  label: string;
  Icon: (p: { className?: string }) => React.ReactElement;
  /** Otras rutas que pertenecen a esta sección. */
  owns: string[];
};

const ITEMS: NavItem[] = [
  { href: "/", label: "Hoy", Icon: IconDumbbell, owns: ["/entrenar"] },
  { href: "/rutinas", label: "Mi plan", Icon: IconList, owns: ["/carrera"] },
  { href: "/progreso", label: "Progreso", Icon: IconChart, owns: ["/historial", "/cuerpo"] },
  { href: "/gente", label: "Gente", Icon: IconPeople, owns: ["/perfil", "/entreno"] },
];

const SETTINGS: NavItem = {
  href: "/ajustes",
  label: "Ajustes",
  Icon: IconSettings,
  owns: ["/ejercicios", "/entrenador", "/admin"],
};

function isActive(pathname: string, { href, owns }: NavItem) {
  if (pathname === href) return true;
  return [...(href === "/" ? [] : [href]), ...owns].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Novedades de otras personas sin ver. */
function Badge({ n, className }: { n: number; className?: string }) {
  if (n === 0) return null;
  return (
    <span className={cx("rounded-full bg-lime-accent px-1.5 text-[11px] font-bold leading-4 text-ink-950", className)}>
      {n > 99 ? "99+" : n}
      <span className="sr-only"> sin ver</span>
    </span>
  );
}

export function Sidebar({ userName, unread }: { userName: string; unread: number }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-52 shrink-0 flex-col border-r border-ink-800 bg-ink-900 px-3 py-5 md:flex">
      <div className="mb-6 px-2">
        <div className="text-lg font-black tracking-tight">
          GYM<span className="text-lime-accent">.</span>
        </div>
        <div className="mt-0.5 truncate text-xs text-ink-400">{userName}</div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {[...ITEMS, SETTINGS].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cx(
              "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors",
              item === SETTINGS && "mt-auto",
              isActive(pathname, item)
                ? "bg-lime-accent/10 text-lime-accent"
                : "text-ink-300 hover:bg-ink-800 hover:text-ink-100",
            )}
          >
            <item.Icon className="h-5 w-5" />
            {item.label}
            {item.href === "/gente" && <Badge n={unread} className="ml-auto" />}
          </Link>
        ))}
        <LogoutButton className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100" />
      </nav>
    </aside>
  );
}

export function TabBar({ unread }: { unread: number }) {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-800 bg-ink-900/95 backdrop-blur md:hidden">
      <div className="flex items-stretch justify-around pb-[env(safe-area-inset-bottom)]">
        {ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cx(
              "relative flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors",
              isActive(pathname, item) ? "text-lime-accent" : "text-ink-400",
            )}
          >
            <item.Icon className="h-6 w-6" />
            {item.href === "/gente" && <Badge n={unread} className="absolute left-1/2 top-1 ml-1.5" />}
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-800 bg-ink-950/90 px-4 py-1.5 backdrop-blur md:hidden">
      <Link href="/" className="text-base font-black tracking-tight">
        GYM<span className="text-lime-accent">.</span>
      </Link>
      <Link href="/ajustes" aria-label="Ajustes" className="rounded-lg p-3 text-ink-300 hover:bg-ink-800">
        <IconSettings className="h-5 w-5" />
      </Link>
    </header>
  );
}
