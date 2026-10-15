import type { EntityId } from "@/ddd/domain/value_objects/shared/entity-id";

/**
 * Raíz de agregado: la única puerta de entrada a un conjunto de objetos que
 * cambian juntos. Un caso de uso carga la raíz, le pide el cambio y la guarda
 * entera — nunca toca sus piezas por separado.
 */
export abstract class AggregateRoot<TId extends EntityId> {
  protected constructor(readonly id: TId) {}

  equals(other: AggregateRoot<TId> | null | undefined): boolean {
    return Boolean(other) && other!.id.equals(this.id);
  }
}
