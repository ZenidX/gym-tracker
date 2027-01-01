"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/infrastructure/http/client";

type Status = "pendiente" | "aceptado" | null;

const LABEL = { pendiente: "Solicitado", aceptado: "Siguiendo" };

export function FollowButton({ username, initial, isPrivate }: { username: string; initial: Status; isPrivate: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (status === "aceptado" && !confirm(`¿Dejar de seguir a @${username}?`)) return;
    setBusy(true);
    try {
      const r = await api<{ follow: Status }>(`/api/social/people/${username}/follow`, { method: status ? "DELETE" : "POST" });
      setStatus(r.follow);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Algo ha fallado");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button onClick={toggle} disabled={busy} className={status ? "btn-ghost shrink-0" : "btn-primary shrink-0"}>
      {status ? LABEL[status] : isPrivate ? "Pedir seguir" : "Seguir"}
    </button>
  );
}
