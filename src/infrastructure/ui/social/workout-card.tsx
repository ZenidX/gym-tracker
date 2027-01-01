"use client";

import Link from "next/link";
import { useState } from "react";
import type { SharedWorkoutDto } from "@/application/use_cases/social/shared-workouts";
import { api } from "@/infrastructure/http/client";
import { compactKg, cx, formatClock, formatDate, formatDuration } from "@/infrastructure/ui/format";
import { IconComment, IconHeart } from "@/infrastructure/ui/icons";
import { Avatar } from "./avatar";

type Sets = SharedWorkoutDto["exercises"][number]["sets"];

const SHOWN = 4;

/** La mejor serie, que es lo que se mira de un vistazo. */
function best(sets: Sets) {
  const top = [...sets].sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0];
  if (top.reps === 0 && top.durationSec) return formatClock(top.durationSec) + (top.distanceKm ? ` · ${top.distanceKm} km` : "");
  return top.weight > 0 ? `${top.weight.toLocaleString("es-ES")} kg × ${top.reps}` : `${top.reps} reps`;
}

export function WorkoutCard({ workout: w, full }: { workout: SharedWorkoutDto; full?: boolean }) {
  const [like, setLike] = useState({ on: w.liked, n: w.likes });

  async function toggleLike() {
    const before = like;
    const on = !before.on;
    setLike({ on, n: before.n + (on ? 1 : -1) });
    try {
      await api(`/api/social/workouts/${w.id}/like`, { method: on ? "POST" : "DELETE" });
    } catch {
      setLike(before);
    }
  }

  const shown = full ? w.exercises : w.exercises.slice(0, SHOWN);
  const rest = w.exercises.length - shown.length;

  return (
    <article className="card space-y-4">
      <div className="flex items-center gap-3">
        <Avatar name={w.author.name} />
        <div className="min-w-0">
          <Link href={`/perfil/${w.author.username}`} className="block truncate text-sm font-semibold hover:underline">
            {w.author.name}
          </Link>
          <div className="text-xs text-ink-400">
            {formatDate(w.date)}
            {w.hidden && " · solo lo ves tú"}
          </div>
        </div>
      </div>

      {full ? (
        <h1 className="text-xl font-bold">{w.title}</h1>
      ) : (
        <h2 className="font-bold">
          <Link href={`/entreno/${w.id}`} className="hover:text-lime-accent">{w.title}</Link>
        </h2>
      )}

      <dl className="flex gap-6 text-sm">
        {[
          ["Duración", formatDuration(w.durationSec)],
          ["Volumen", `${compactKg(w.totalVolume)} kg`],
          ["Series", String(w.totalSets)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-ink-400">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <ul className={full ? "space-y-4" : "space-y-1.5"}>
        {shown.map((e, i) => (
          <li key={i} className="text-sm">
            <div className="flex justify-between gap-3">
              <span className={cx("min-w-0", full ? "font-semibold" : "truncate")}>
                <span className="tabular-nums text-ink-400">{e.sets.length} × </span>
                {e.name}
              </span>
              {!full && <span className="shrink-0 tabular-nums text-ink-400">{best(e.sets)}</span>}
            </div>
            {full && (
              <ol className="mt-1 flex flex-wrap gap-1.5">
                {e.sets.map((s, si) => (
                  <li key={si} className="chip tabular-nums">{s.warmup && "W · "}{best([s])}</li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <Link href={`/entreno/${w.id}`} className="block text-sm text-ink-400 hover:text-ink-100">
          {rest === 1 ? "Ver 1 ejercicio más" : `Ver ${rest} ejercicios más`}
        </Link>
      )}

      <div className="flex gap-2 border-t border-ink-800 pt-2">
        <button
          onClick={toggleLike} aria-pressed={like.on} aria-label={`Me gusta, ${like.n}`}
          className={cx("flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-ink-800", like.on ? "text-lime-accent" : "text-ink-300")}
        >
          <IconHeart className={cx("h-5 w-5", like.on && "fill-current")} />
          {like.n}
        </button>
        <Link
          href={`/entreno/${w.id}#comentarios`} aria-label={`Comentarios, ${w.comments}`}
          className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-ink-300 hover:bg-ink-800"
        >
          <IconComment className="h-5 w-5" />
          {w.comments}
        </Link>
      </div>
    </article>
  );
}
