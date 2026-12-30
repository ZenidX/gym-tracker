// Servicio de dominio: qué toca hoy.
//
// Un plan es una vuelta que se repite (Tabla 1, Tabla 2, carrera…). Toca lo que
// va después de lo último que se hizo, sin calendario: saltarse una semana no
// deja sesiones "atrasadas".

/**
 * @param cycle claves del plan, en orden
 * @param done  claves de lo ya hecho, de más reciente a más antiguo
 */
export function nextInCycle(cycle: readonly string[], done: readonly string[]): number {
  if (cycle.length === 0) return -1;
  const last = done.find((key) => cycle.includes(key));
  return last === undefined ? 0 : (cycle.indexOf(last) + 1) % cycle.length;
}
