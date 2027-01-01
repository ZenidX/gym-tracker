"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/infrastructure/ui/format";

export function PeopleTabs({ username, unread = 0 }: { username: string; unread?: number }) {
  const pathname = usePathname();
  const tabs = [
    { href: "/gente", label: "Entrenos" },
    { href: "/gente/buscar", label: "Buscar" },
    { href: "/gente/actividad", label: "Actividad", badge: unread },
    { href: `/perfil/${username}`, label: "Mi perfil" },
  ];
  return (
    <nav aria-label="Gente" className="flex gap-5 overflow-x-auto border-b border-ink-800">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={pathname === t.href ? "page" : undefined}
          className={cx(
            "flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 text-sm font-medium",
            pathname === t.href ? "border-lime-accent text-ink-100" : "border-transparent text-ink-400",
          )}
        >
          {t.label}
          {!!t.badge && (
            <span className="rounded-full bg-lime-accent px-1.5 text-[11px] font-bold text-ink-950">{t.badge}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
