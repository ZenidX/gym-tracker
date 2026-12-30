"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/infrastructure/http/client";
import { formatDate, round } from "@/infrastructure/ui/format";
import { TrendLineChart } from "./charts";
import { IconTrash } from "./icons";

type BodyLog = {
  id: string;
  date: string;
  weightKg: number | null;
  bodyFatPct: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  notes: string;
};

const FIELDS = [
  { key: "weightKg", label: "Peso (kg)", step: "0.1" },
  { key: "bodyFatPct", label: "Grasa (%)", step: "0.1" },
  { key: "chestCm", label: "Pecho (cm)", step: "0.5" },
  { key: "waistCm", label: "Cintura (cm)", step: "0.5" },
  { key: "hipCm", label: "Cadera (cm)", step: "0.5" },
  { key: "armCm", label: "Brazo (cm)", step: "0.5" },
  { key: "thighCm", label: "Muslo (cm)", step: "0.5" },
] as const;

const today = () => new Date().toISOString().slice(0, 10);

export function BodyView() {
  const [logs, setLogs] = useState<BodyLog[] | null>(null);
  const [form, setForm] = useState<Record<string, string>>({ date: today() });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const list = await api<BodyLog[]>("/api/body");
    setLogs(list);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  const weightSeries = useMemo(
    () =>
      [...(logs ?? [])]
        .filter((l) => l.weightKg != null)
        .reverse()
        .map((l) => ({ label: formatDate(l.date, { day: "2-digit", month: "short" }), peso: l.weightKg as number })),
    [logs],
  );

  const last = logs?.[0];
  const prev = logs?.[1];
  const delta =
    last?.weightKg != null && prev?.weightKg != null ? round(last.weightKg - prev.weightKg, 1) : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = { date: form.date || today(), notes: form.notes ?? "" };
      for (const f of FIELDS) {
        const v = form[f.key];
        payload[f.key] = v === undefined || v === "" ? null : Number(v);
      }
      await api("/api/body", { method: "POST", json: payload });
      setForm({ date: today() });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("¿Borrar este registro?")) return;
    await api(`/api/body/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Cuerpo</h1>

      {last && (
        <section className="grid grid-cols-3 gap-3">
          <Stat label="Último peso" value={last.weightKg != null ? `${last.weightKg} kg` : "—"} />
          <Stat
            label="Variación"
            value={delta === null ? "—" : `${delta > 0 ? "+" : ""}${delta} kg`}
          />
          <Stat label="Registros" value={String(logs?.length ?? 0)} />
        </section>
      )}

      {weightSeries.length >= 2 && (
        <section className="card">
          <h2 className="mb-1 font-semibold">Evolución del peso</h2>
          <p className="mb-3 text-xs text-ink-400">Todos los registros con peso.</p>
          <TrendLineChart data={weightSeries} dataKey="peso" unit="kg" />
        </section>
      )}

      <form onSubmit={submit} className="card space-y-3">
        <h2 className="font-semibold">Nuevo registro</h2>
        <p className="-mt-2 text-xs text-ink-400">
          Rellena solo lo que quieras: un registro por día, se sobrescribe si repites fecha.
        </p>

        <div>
          <label className="label" htmlFor="date">
            Fecha
          </label>
          <input
            id="date"
            type="date"
            className="input"
            value={form.date ?? today()}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FIELDS.map((f) => (
            <label key={f.key} className="block">
              <span className="label">{f.label}</span>
              <input
                type="number"
                inputMode="decimal"
                step={f.step}
                className="input"
                placeholder="—"
                value={form[f.key] ?? ""}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              />
            </label>
          ))}
        </div>

        <div>
          <label className="label" htmlFor="bnotes">
            Notas
          </label>
          <input
            id="bnotes"
            className="input"
            placeholder="Contexto: en ayunas, después de entrenar…"
            value={form.notes ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </div>

        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Guardando…" : "Guardar registro"}
        </button>
      </form>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">Registros</h2>
        {logs === null ? (
          <p className="text-sm text-ink-400">Cargando…</p>
        ) : logs.length === 0 ? (
          <p className="card text-sm text-ink-400">Todavía no hay registros.</p>
        ) : (
          <ul className="space-y-2">
            {logs.map((l) => (
              <li key={l.id} className="flex items-start justify-between gap-3 card py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{formatDate(l.date)}</div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-400">
                    {l.weightKg != null && <span>{l.weightKg} kg</span>}
                    {l.bodyFatPct != null && <span>{l.bodyFatPct}% grasa</span>}
                    {l.chestCm != null && <span>pecho {l.chestCm}</span>}
                    {l.waistCm != null && <span>cintura {l.waistCm}</span>}
                    {l.hipCm != null && <span>cadera {l.hipCm}</span>}
                    {l.armCm != null && <span>brazo {l.armCm}</span>}
                    {l.thighCm != null && <span>muslo {l.thighCm}</span>}
                  </div>
                  {l.notes && <p className="mt-1 text-xs text-ink-300">{l.notes}</p>}
                </div>
                <button
                  onClick={() => remove(l.id)}
                  className="shrink-0 rounded-lg p-2 text-ink-400 hover:bg-ink-800 hover:text-red-300"
                  aria-label="Borrar registro"
                >
                  <IconTrash className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}
