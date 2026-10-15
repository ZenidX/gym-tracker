// Identificador de entidad. Envuelve el ObjectId de Mongo como cadena para que
// el dominio no dependa del driver: la infraestructura convierte en los bordes.

export abstract class EntityId {
  protected constructor(readonly value: string) {}

  equals(other: EntityId | null | undefined): boolean {
    return Boolean(other) && other!.value === this.value && other!.constructor === this.constructor;
  }

  toString(): string {
    return this.value;
  }
}

const OBJECT_ID = /^[0-9a-f]{24}$/i;

export function assertObjectId(value: string, label: string): string {
  if (!OBJECT_ID.test(value)) {
    throw new Error(`${label} no es un identificador válido: ${value}`);
  }
  return value;
}
