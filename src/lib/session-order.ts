/**
 * En qué orden se hacen las series de una sesión. Un ejercicio suelto se acaba
 * antes de pasar al siguiente; los de un mismo bloque se hacen en circuito, una
 * serie de cada por vuelta.
 */

export type SetPosition = { ex: number; set: number };

type Exercise = { block: string; sets: { done: boolean }[] };

export function sessionOrder(exercises: readonly Exercise[]): SetPosition[] {
  const order: SetPosition[] = [];
  let i = 0;
  while (i < exercises.length) {
    let end = i + 1;
    if (exercises[i].block) while (exercises[end]?.block === exercises[i].block) end++;

    const group = exercises.slice(i, end);
    const rounds = Math.max(0, ...group.map((e) => e.sets.length));
    for (let set = 0; set < rounds; set++) {
      group.forEach((e, k) => {
        if (set < e.sets.length) order.push({ ex: i + k, set });
      });
    }
    i = end;
  }
  return order;
}

/** Siguiente serie sin hacer después de `from`; si no quedan, la primera pendiente. */
export function nextPending(exercises: readonly Exercise[], from: SetPosition | null): SetPosition | null {
  const order = sessionOrder(exercises);
  const pending = (p: SetPosition) =>
    !exercises[p.ex].sets[p.set].done && !(p.ex === from?.ex && p.set === from.set);
  const at = from ? order.findIndex((p) => p.ex === from.ex && p.set === from.set) : -1;
  return order.slice(at + 1).find(pending) ?? order.find(pending) ?? null;
}
