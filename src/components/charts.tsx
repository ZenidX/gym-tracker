"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/**
 * Una sola serie por gráfica: la identidad la da el título, así que no hay
 * leyenda ni paleta categórica. Rejilla y ejes recesivos, marca en acento.
 */
const ACCENT = "#c9f31d";
const GRID = "#2a2a31";
const AXIS = "#8b8b96";
const SURFACE = "#16161a";

const axisProps = {
  stroke: GRID,
  tick: { fill: AXIS, fontSize: 11 },
  tickLine: false,
  axisLine: { stroke: GRID },
};

function TooltipBox({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: { value: number | string }[];
  label?: string | number;
  unit: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-xs shadow-lg">
      <div className="text-ink-400">{label}</div>
      <div className="mt-0.5 font-semibold text-ink-100">
        {typeof payload[0].value === "number"
          ? payload[0].value.toLocaleString("es-ES")
          : payload[0].value}{" "}
        {unit}
      </div>
    </div>
  );
}

export function WeeklyVolumeChart({ data }: { data: { label: string; volume: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 20, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
        <YAxis {...axisProps} width={48} tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
        <Tooltip cursor={{ fill: "#ffffff0d" }} content={<TooltipBox unit="kg" />} />
        <Bar dataKey="volume" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MuscleSetsChart({ data }: { data: { muscleGroup: string; sets: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 30)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" {...axisProps} />
        <YAxis type="category" dataKey="muscleGroup" {...axisProps} width={86} />
        <Tooltip cursor={{ fill: "#ffffff0d" }} content={<TooltipBox unit="series" />} />
        <Bar dataKey="sets" fill={ACCENT} radius={[0, 4, 4, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendLineChart({
  data,
  dataKey,
  unit,
}: {
  data: { label: string; [k: string]: string | number }[];
  dataKey: string;
  unit: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
        <YAxis {...axisProps} width={48} domain={["auto", "auto"]} />
        <Tooltip cursor={{ stroke: GRID }} content={<TooltipBox unit={unit} />} />
        <Line
          type="monotone"
          dataKey={dataKey}
          stroke={ACCENT}
          strokeWidth={2}
          dot={{ r: 3, fill: ACCENT, stroke: SURFACE, strokeWidth: 2 }}
          activeDot={{ r: 5, fill: ACCENT, stroke: SURFACE, strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
