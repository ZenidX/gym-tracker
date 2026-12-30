"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { api } from "@/infrastructure/http/client";
import { cx, MUSCLE_COLORS } from "@/infrastructure/ui/format";
import { IconPlus } from "./icons";

export type PickerExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  secondaryGroups?: string[];
  equipment: string;
  category?: string;
  level?: string | null;
  mechanic?: string | null;
  isBodyweight?: boolean;
  isCardio?: boolean;
  custom?: boolean;
  image?: string | null;
};

/** Los 17 del catálogo, en orden de arriba abajo del cuerpo. */
const GROUPS = [
  "pecho",
  "espalda",
  "lumbar",
  "trapecio",
  "cuello",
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
  "cuerpo completo",
];

/** Lo que hay en casa primero: es lo que más se filtra. */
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

const CATEGORIES = ["fuerza", "powerlifting", "halterofilia", "pliometria", "estiramiento", "strongman", "cardio"];

export function ExercisePicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (ex: PickerExercise) => void;
}) {
  const [all, setAll] = useState<PickerExercise[]>([]);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [secundarios, setSecundarios] = useState(true);
  const [verFiltros, setVerFiltros] = useState(false);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGroup, setNewGroup] = useState("pecho");
  const [newEquipment, setNewEquipment] = useState("barra");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || all.length > 0) return;
    setLoading(true);
    api<PickerExercise[]>("/api/exercises")
      .then(setAll)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [open, all.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((e) => {
      if (equipment && e.equipment !== equipment) return false;
      if (category && (e.category ?? "otro") !== category) return false;
      if (group) {
        const enPrimario = e.muscleGroup === group;
        const enSecundario = secundarios && (e.secondaryGroups ?? []).includes(group);
        if (!enPrimario && !enSecundario) return false;
      }
      if (q && !e.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, query, group, equipment, category, secundarios]);

  const filtrosActivos = [group, equipment, category].filter(Boolean).length;

  function limpiar() {
    setGroup(null);
    setEquipment(null);
    setCategory(null);
  }

  async function createExercise(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = await api<PickerExercise>("/api/exercises", {
        method: "POST",
        json: { name: newName.trim(), muscleGroup: newGroup, equipment: newEquipment },
      });
      const full = { ...created, equipment: newEquipment, custom: true };
      setAll((prev) => [...prev, full].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName("");
      setCreating(false);
      onPick(full);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl border border-ink-700 bg-ink-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-3 border-b border-ink-800 p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Añadir ejercicio</h3>
            <button onClick={onClose} className="text-sm text-ink-400 hover:text-ink-100">
              Cerrar
            </button>
          </div>

          <input
            autoFocus
            className="input"
            placeholder="Buscar (también en español: sentadilla, pec deck…)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="flex items-center gap-2">
            <button
              onClick={() => setVerFiltros((v) => !v)}
              className={cx("chip", filtrosActivos > 0 && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent")}
            >
              Filtros{filtrosActivos > 0 ? ` · ${filtrosActivos}` : ""}
            </button>
            {filtrosActivos > 0 && (
              <button onClick={limpiar} className="chip">
                Limpiar
              </button>
            )}
            <span className="ml-auto text-xs text-ink-400">{filtered.length} ejercicios</span>
          </div>

          {verFiltros && (
            <div className="space-y-2 rounded-xl border border-ink-800 bg-ink-850 p-3">
              <div>
                <div className="label mb-1">Músculo</div>
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  <button
                    onClick={() => setGroup(null)}
                    className={cx("chip shrink-0", !group && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent")}
                  >
                    todos
                  </button>
                  {GROUPS.map((g) => (
                    <button
                      key={g}
                      onClick={() => setGroup(group === g ? null : g)}
                      className={cx(
                        "chip shrink-0 gap-1.5 capitalize",
                        group === g && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent",
                      )}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: MUSCLE_COLORS[g] ?? "#94a3b8" }}
                      />
                      {g}
                    </button>
                  ))}
                </div>
                <label className="mt-1 flex items-center gap-2 text-xs text-ink-400">
                  <input
                    type="checkbox"
                    checked={secundarios}
                    onChange={(e) => setSecundarios(e.target.checked)}
                    className="h-3.5 w-3.5 accent-lime-accent"
                  />
                  incluir ejercicios donde ese músculo es secundario
                </label>
              </div>

              <div>
                <div className="label mb-1">Material</div>
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  <button
                    onClick={() => setEquipment(null)}
                    className={cx("chip shrink-0", !equipment && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent")}
                  >
                    todo
                  </button>
                  {EQUIPMENT.map((eq) => (
                    <button
                      key={eq}
                      onClick={() => setEquipment(equipment === eq ? null : eq)}
                      className={cx(
                        "chip shrink-0 capitalize",
                        equipment === eq && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent",
                      )}
                    >
                      {eq}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="label mb-1">Tipo</div>
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  <button
                    onClick={() => setCategory(null)}
                    className={cx("chip shrink-0", !category && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent")}
                  >
                    todo
                  </button>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCategory(category === c ? null : c)}
                      className={cx(
                        "chip shrink-0 capitalize",
                        category === c && "border-lime-accent/50 bg-lime-accent/10 text-lime-accent",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {loading && <p className="p-4 text-sm text-ink-400">Cargando el catálogo…</p>}
          {!loading && filtered.length === 0 && (
            <p className="p-4 text-sm text-ink-400">Sin resultados con estos filtros. Puedes crear uno nuevo abajo.</p>
          )}
          <ul>
            {filtered.slice(0, 200).map((e) => {
              const secundarioDe = group && e.muscleGroup !== group;
              return (
                <li key={e.id}>
                  <button
                    onClick={() => onPick(e)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink-800"
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-ink-800">
                      {e.image ? (
                        <Image src={e.image} alt="" fill sizes="44px" className="object-cover" />
                      ) : (
                        <span
                          className="absolute inset-0 m-auto h-2.5 w-2.5 rounded-full"
                          style={{ background: MUSCLE_COLORS[e.muscleGroup] ?? "#94a3b8" }}
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{e.name}</span>
                      <span className="block truncate text-xs capitalize text-ink-400">
                        {e.muscleGroup}
                        {(e.secondaryGroups ?? []).length > 0 && ` + ${(e.secondaryGroups ?? []).join(", ")}`}
                        {" · "}
                        {e.equipment}
                        {e.custom && " · propio"}
                      </span>
                    </span>
                    {secundarioDe && <span className="chip shrink-0 text-[10px]">secundario</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          {filtered.length > 200 && (
            <p className="px-4 py-2 text-xs text-ink-400">
              Mostrando 200 de {filtered.length}. Afina la búsqueda o los filtros.
            </p>
          )}
        </div>

        <div className="border-t border-ink-800 p-4">
          {creating ? (
            <form onSubmit={createExercise} className="space-y-2">
              <input
                className="input"
                placeholder="Nombre del ejercicio"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                minLength={2}
              />
              <div className="grid grid-cols-2 gap-2">
                <select className="input capitalize" value={newGroup} onChange={(e) => setNewGroup(e.target.value)}>
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <select
                  className="input capitalize"
                  value={newEquipment}
                  onChange={(e) => setNewEquipment(e.target.value)}
                >
                  {EQUIPMENT.map((eq) => (
                    <option key={eq} value={eq}>
                      {eq}
                    </option>
                  ))}
                </select>
              </div>
              {error && <p className="text-sm text-red-300">{error}</p>}
              <div className="flex gap-2">
                <button type="submit" className="btn-primary flex-1">
                  Crear y añadir
                </button>
                <button type="button" onClick={() => setCreating(false)} className="btn-ghost">
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <button onClick={() => setCreating(true)} className="btn-ghost w-full">
              <IconPlus className="h-4 w-4" />
              Crear ejercicio personalizado
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
