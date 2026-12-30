"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cx, MUSCLE_COLORS } from "@/infrastructure/ui/format";

type Item = {
  id: string;
  name: string;
  aliases: string[];
  muscleGroup: string;
  equipment: string;
  category: string;
  level: string | null;
  custom: boolean;
  image: string | null;
};

const GROUPS = [
  "pecho",
  "espalda",
  "lumbar",
  "trapecio",
  "hombro",
  "biceps",
  "triceps",
  "antebrazo",
  "core",
  "cuadriceps",
  "femoral",
  "gluteo",
  "aductores",
  "gemelo",
  "cardio",
  "cuello",
  "cuerpo completo",
];

// Fuerza primero: es lo que se busca durante una sesión.
const CATEGORIES = ["fuerza", "powerlifting", "halterofilia", "pliometria", "estiramiento", "strongman", "cardio"];

const EQUIPMENT = [
  "barra",
  "mancuerna",
  "peso corporal",
  "kettlebell",
  "banda",
  "maquina",
  "polea",
  "balon medicinal",
  "fitball",
  "foam roller",
  "cardio",
  "otro",
];

const PAGE = 60;

export function ExerciseGallery({ exercises }: { exercises: Item[] }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter(
      (e) =>
        (!group || e.muscleGroup === group) &&
        (!category || e.category === category) &&
        (!equipment || e.equipment === equipment) &&
        (!q ||
          e.name.toLowerCase().includes(q) ||
          (e.aliases ?? []).some((a) => a.toLowerCase().includes(q))),
    );
  }, [exercises, query, group, category, equipment]);

  function reset(fn: () => void) {
    fn();
    setVisible(PAGE);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Ejercicios</h1>
        <p className="text-sm text-ink-400">
          {exercises.length} en el catálogo
          {filtered.length !== exercises.length && ` · ${filtered.length} con estos filtros`}
        </p>
      </div>

      <input
        className="input"
        placeholder="Buscar ejercicio…"
        value={query}
        onChange={(e) => reset(() => setQuery(e.target.value))}
      />

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <button
          onClick={() => reset(() => setCategory(null))}
          className={cx("chip shrink-0", !category && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent")}
        >
          todo
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => reset(() => setCategory(category === c ? null : c))}
            className={cx(
              "chip shrink-0 capitalize",
              category === c && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <button
          onClick={() => reset(() => setGroup(null))}
          className={cx("chip shrink-0", !group && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent")}
        >
          todos
        </button>
        {GROUPS.map((g) => (
          <button
            key={g}
            onClick={() => reset(() => setGroup(group === g ? null : g))}
            className={cx(
              "chip shrink-0 capitalize",
              group === g && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent",
            )}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <button
          onClick={() => reset(() => setEquipment(null))}
          className={cx("chip shrink-0", !equipment && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent")}
        >
          todo el material
        </button>
        {EQUIPMENT.map((eq) => (
          <button
            key={eq}
            onClick={() => reset(() => setEquipment(equipment === eq ? null : eq))}
            className={cx(
              "chip shrink-0 capitalize",
              equipment === eq && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent",
            )}
          >
            {eq}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="card text-sm text-ink-400">Sin resultados.</p>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.slice(0, visible).map((e) => (
              <li key={e.id}>
                <Link
                  href={`/ejercicios/${e.id}`}
                  className="block overflow-hidden rounded-2xl border border-ink-700/70 bg-ink-850 transition-colors hover:border-ink-600"
                >
                  <div className="relative aspect-4/3 bg-ink-800">
                    {e.image ? (
                      <Image
                        src={e.image}
                        alt={e.name}
                        fill
                        sizes="(max-width: 640px) 50vw, 25vw"
                        className="object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span
                          className="h-8 w-8 rounded-full opacity-40"
                          style={{ background: MUSCLE_COLORS[e.muscleGroup] ?? "#94a3b8" }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="line-clamp-2 text-sm font-medium">{e.name}</div>
                    <div className="truncate text-xs capitalize text-ink-400">
                      {e.muscleGroup} · {e.equipment}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {visible < filtered.length && (
            <button onClick={() => setVisible((v) => v + PAGE)} className="btn-ghost w-full">
              Ver más ({filtered.length - visible} restantes)
            </button>
          )}
        </>
      )}
    </div>
  );
}
