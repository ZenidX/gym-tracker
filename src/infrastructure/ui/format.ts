export function formatDate(d: string | Date, opts?: Intl.DateTimeFormatOptions) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("es-ES", opts ?? { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function formatDuration(sec: number) {
  if (!sec || sec < 0) return "sin medir";
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  return `${m} min`;
}

export function formatClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function round(n: number, decimals = 1) {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

/** 12500 → "12,5k" para tarjetas de volumen. */
export function compactKg(n: number) {
  if (n >= 1000) return `${round(n / 1000, 1).toLocaleString("es-ES")}k`;
  return round(n, 0).toLocaleString("es-ES");
}

export const MUSCLE_COLORS: Record<string, string> = {
  pecho: "#f97316",
  espalda: "#3b82f6",
  hombro: "#a855f7",
  biceps: "#22c55e",
  triceps: "#14b8a6",
  cuadriceps: "#ef4444",
  femoral: "#eab308",
  gluteo: "#ec4899",
  gemelo: "#8b5cf6",
  core: "#06b6d4",
  antebrazo: "#84cc16",
  cardio: "#f43f5e",
  "cuerpo completo": "#64748b",
  otro: "#94a3b8",
};
