"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";

/** Botones que hacen una cosa y refrescan la página. */
function Action({ path, method, label, className, question }: {
  path: string;
  method: "POST" | "DELETE";
  label: string;
  className: string;
  question?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run() {
    if (question && !confirm(question)) return;
    setBusy(true);
    try {
      await api(`/api/social/${path}`, { method });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Algo ha fallado");
    } finally {
      setBusy(false);
    }
  }

  return <button onClick={run} disabled={busy} className={className}>{label}</button>;
}

export function RequestActions({ username }: { username: string }) {
  return (
    <div className="flex shrink-0 gap-2">
      <Action path={`people/${username}/follower`} method="POST" label="Aceptar" className="btn-primary px-3" />
      <Action path={`people/${username}/follower`} method="DELETE" label="Rechazar" className="btn-ghost px-3" />
    </div>
  );
}

export function UnblockButton({ username }: { username: string }) {
  return <Action path={`people/${username}/block`} method="DELETE" label="Desbloquear" className="btn-ghost shrink-0" />;
}

export function ProfileMenu({ username, followsYou }: { username: string; followsYou: boolean }) {
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center text-sm text-ink-400">Más opciones</summary>
      <div className="flex flex-wrap gap-2 pt-1">
        {followsYou && (
          <Action
            path={`people/${username}/follower`} method="DELETE" label="Quitar de mis seguidores" className="btn-ghost"
            question={`¿Quitar a @${username} de tus seguidores?`}
          />
        )}
        <Action
          path={`people/${username}/block`} method="POST" label="Bloquear" className="btn-danger"
          question={`¿Bloquear a @${username}? Dejaréis de veros y se borran sus comentarios en tus entrenos.`}
        />
      </div>
    </details>
  );
}
