"use client";

import { useState } from "react";
import type { FeedPageDto } from "@/application/use_cases/social/shared-workouts";
import { api } from "@/infrastructure/http/client";
import { WorkoutCard } from "./workout-card";

export function FeedList({ first, person }: { first: FeedPageDto; person?: string }) {
  const [older, setOlder] = useState<FeedPageDto | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const next = (older ?? first).next;

  async function more() {
    setState("busy");
    try {
      const q = new URLSearchParams({ before: next!, ...(person ? { de: person } : {}) });
      const page = await api<FeedPageDto>(`/api/social/feed?${q}`);
      setOlder((o) => ({ items: [...(o?.items ?? []), ...page.items], next: page.next }));
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      {[...first.items, ...(older?.items ?? [])].map((w) => <WorkoutCard key={w.id} workout={w} />)}
      {next && (
        <button onClick={more} disabled={state === "busy"} className="btn-ghost w-full">
          {state === "busy" ? "Cargando…" : state === "error" ? "No ha cargado. Reintentar" : "Ver más"}
        </button>
      )}
    </div>
  );
}
