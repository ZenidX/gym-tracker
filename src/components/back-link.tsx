"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Vuelve por donde se vino cuando hay historial, y cae al destino fijo cuando se
 * entra directo (enlace compartido, recarga, pestaña nueva).
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  const [puedeVolver, setPuedeVolver] = useState(false);

  useEffect(() => {
    setPuedeVolver(window.history.length > 1);
  }, []);

  if (!puedeVolver) {
    return (
      <Link href={href} className="text-sm text-ink-400 hover:text-ink-100">
        ← {label}
      </Link>
    );
  }

  return (
    <button onClick={() => router.back()} className="text-sm text-ink-400 hover:text-ink-100">
      ← Atrás
    </button>
  );
}
