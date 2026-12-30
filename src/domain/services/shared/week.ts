/** Lunes de la semana ISO de una fecha. */
export function startOfWeek(d: Date) {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  const day = (date.getDay() + 6) % 7; // 0 = lunes
  date.setDate(date.getDate() - day);
  return date;
}

export function weekKey(d: Date) {
  return startOfWeek(d).toISOString().slice(0, 10);
}

export function daysAgo(n: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}
