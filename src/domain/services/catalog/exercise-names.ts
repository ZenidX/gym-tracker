import names from "@/domain/services/catalog/exercise-names.json";

const SPANISH: Record<string, string> = names;

/**
 * Nombre con el que se ve un ejercicio en el plan y en el historial. El catálogo
 * sigue en inglés; aquí solo están los que se usan, y el resto se queda igual.
 */
export const displayName = (name: string): string => SPANISH[name] ?? name;
