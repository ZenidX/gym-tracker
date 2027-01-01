/**
 * En qué orden se hacen las series de una sesión. Cada ejercicio se acaba antes de
 * pasar al siguiente. Los bloques de tres o más son circuitos y, si se pide
 * (`rounds`), van por vueltas: una serie de cada.
 */

const CIRCUIT_MIN = 3;

export type SetPosition = { ex: number; set: number };

type Exercise = { block: string; sets: { done: boolean }[] };

/** ¿Ese ejercicio es de un circuito, que se puede hacer por vueltas? */
export function inCircuit(exercises: readonly { block: string }[], ex: number): boolean {
  const { block } = exercises[ex];
  return !!block && exercises.filter((e) => e.block === block).length >= CIRCUIT_MIN;
}

export function sessionOrder(exercises: readonly Exercise[], rounds: boolean): SetPosition[] {
  const order: SetPosition[] = [];
  let i = 0;
  while (i < exercises.length) {
    let end = i + 1;
    if (rounds && inCircuit(exercises, i)) while (exercises[end]?.block === exercises[i].block) end++;

    const group = exercises.slice(i, end);
    const laps = Math.max(0, ...group.map((e) => e.sets.length));
    for (let set = 0; set < laps; set++) {
      group.forEach((e, k) => {
        if (set < e.sets.length) order.push({ ex: i + k, set });
      });
    }
    i = end;
  }
  return order;
}

/** Siguiente serie sin hacer después de `from`; si no quedan, la primera pendiente. */
export function nextPending(exercises: readonly Exercise[], from: SetPosition | null, rounds: boolean): SetPosition | null {
  const order = sessionOrder(exercises, rounds);
  const pending = (p: SetPosition) =>
    !exercises[p.ex].sets[p.set].done && !(p.ex === from?.ex && p.set === from.set);
  const at = from ? order.findIndex((p) => p.ex === from.ex && p.set === from.set) : -1;
  return order.slice(at + 1).find(pending) ?? order.find(pending) ?? null;
}
