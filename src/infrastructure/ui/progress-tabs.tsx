"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/infrastructure/ui/format";

const TABS = [
  { href: "/progreso", label: "Resumen" },
  { href: "/historial", label: "Historial" },
  { href: "/cuerpo", label: "Peso y medidas" },
];

export function ProgressTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Progreso" className="mb-5 flex gap-5 border-b border-ink-800">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={pathname === t.href ? "page" : undefined}
          className={cx(
            "flex min-h-11 items-center border-b-2 text-sm font-medium",
            pathname === t.href ? "border-lime-accent text-ink-100" : "border-transparent text-ink-400",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
