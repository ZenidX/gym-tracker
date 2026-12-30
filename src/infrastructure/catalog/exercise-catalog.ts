import type { MuscleGroup } from "@/infrastructure/persistence/mongoose/models";

export type CatalogEntry = {
  name: string;
  muscleGroup: MuscleGroup;
  secondaryGroups?: MuscleGroup[];
  equipment: string;
  isBodyweight?: boolean;
  isCardio?: boolean;
};

/**
 * Catálogo global. Se siembra con userId=null la primera vez que arranca la
 * app (ver `ensureCatalog`). Los ejercicios propios del usuario llevan userId.
 */
export const EXERCISE_CATALOG: CatalogEntry[] = [
  // Pecho
  { name: "Press banca", muscleGroup: "pecho", secondaryGroups: ["triceps", "hombro"], equipment: "barra" },
  { name: "Press banca inclinado", muscleGroup: "pecho", secondaryGroups: ["hombro"], equipment: "barra" },
  { name: "Press banca declinado", muscleGroup: "pecho", secondaryGroups: ["triceps"], equipment: "barra" },
  { name: "Press mancuernas", muscleGroup: "pecho", secondaryGroups: ["triceps"], equipment: "mancuerna" },
  { name: "Press mancuernas inclinado", muscleGroup: "pecho", secondaryGroups: ["hombro"], equipment: "mancuerna" },
  { name: "Aperturas con mancuernas", muscleGroup: "pecho", equipment: "mancuerna" },
  { name: "Cruces en polea", muscleGroup: "pecho", equipment: "polea" },
  { name: "Press en máquina", muscleGroup: "pecho", equipment: "maquina" },
  { name: "Fondos en paralelas", muscleGroup: "pecho", secondaryGroups: ["triceps"], equipment: "peso corporal", isBodyweight: true },
  { name: "Flexiones", muscleGroup: "pecho", secondaryGroups: ["triceps", "core"], equipment: "peso corporal", isBodyweight: true },

  // Espalda
  { name: "Dominadas", muscleGroup: "espalda", secondaryGroups: ["biceps"], equipment: "peso corporal", isBodyweight: true },
  { name: "Dominadas supinas", muscleGroup: "espalda", secondaryGroups: ["biceps"], equipment: "peso corporal", isBodyweight: true },
  { name: "Jalón al pecho", muscleGroup: "espalda", secondaryGroups: ["biceps"], equipment: "polea" },
  { name: "Remo con barra", muscleGroup: "espalda", secondaryGroups: ["biceps"], equipment: "barra" },
  { name: "Remo con mancuerna", muscleGroup: "espalda", secondaryGroups: ["biceps"], equipment: "mancuerna" },
  { name: "Remo en polea baja", muscleGroup: "espalda", secondaryGroups: ["biceps"], equipment: "polea" },
  { name: "Remo en máquina", muscleGroup: "espalda", equipment: "maquina" },
  { name: "Peso muerto", muscleGroup: "espalda", secondaryGroups: ["femoral", "gluteo"], equipment: "barra" },
  { name: "Peso muerto rumano", muscleGroup: "femoral", secondaryGroups: ["gluteo", "espalda"], equipment: "barra" },
  { name: "Pullover en polea", muscleGroup: "espalda", equipment: "polea" },
  { name: "Face pull", muscleGroup: "hombro", secondaryGroups: ["espalda"], equipment: "polea" },

  // Hombro
  { name: "Press militar", muscleGroup: "hombro", secondaryGroups: ["triceps"], equipment: "barra" },
  { name: "Press hombro mancuernas", muscleGroup: "hombro", secondaryGroups: ["triceps"], equipment: "mancuerna" },
  { name: "Elevaciones laterales", muscleGroup: "hombro", equipment: "mancuerna" },
  { name: "Elevaciones frontales", muscleGroup: "hombro", equipment: "mancuerna" },
  { name: "Pájaros (deltoides posterior)", muscleGroup: "hombro", equipment: "mancuerna" },
  { name: "Press Arnold", muscleGroup: "hombro", equipment: "mancuerna" },
  { name: "Encogimientos", muscleGroup: "espalda", equipment: "mancuerna" },

  // Bíceps
  { name: "Curl con barra", muscleGroup: "biceps", equipment: "barra" },
  { name: "Curl con mancuernas", muscleGroup: "biceps", equipment: "mancuerna" },
  { name: "Curl martillo", muscleGroup: "biceps", secondaryGroups: ["antebrazo"], equipment: "mancuerna" },
  { name: "Curl predicador", muscleGroup: "biceps", equipment: "barra" },
  { name: "Curl en polea", muscleGroup: "biceps", equipment: "polea" },
  { name: "Curl concentrado", muscleGroup: "biceps", equipment: "mancuerna" },

  // Tríceps
  { name: "Extensión de tríceps en polea", muscleGroup: "triceps", equipment: "polea" },
  { name: "Press francés", muscleGroup: "triceps", equipment: "barra" },
  { name: "Patada de tríceps", muscleGroup: "triceps", equipment: "mancuerna" },
  { name: "Fondos en banco", muscleGroup: "triceps", equipment: "peso corporal", isBodyweight: true },
  { name: "Press cerrado", muscleGroup: "triceps", secondaryGroups: ["pecho"], equipment: "barra" },

  // Pierna
  { name: "Sentadilla", muscleGroup: "cuadriceps", secondaryGroups: ["gluteo", "femoral"], equipment: "barra" },
  { name: "Sentadilla frontal", muscleGroup: "cuadriceps", secondaryGroups: ["core"], equipment: "barra" },
  { name: "Prensa de piernas", muscleGroup: "cuadriceps", secondaryGroups: ["gluteo"], equipment: "maquina" },
  { name: "Extensión de cuádriceps", muscleGroup: "cuadriceps", equipment: "maquina" },
  { name: "Curl femoral tumbado", muscleGroup: "femoral", equipment: "maquina" },
  { name: "Curl femoral sentado", muscleGroup: "femoral", equipment: "maquina" },
  { name: "Zancadas", muscleGroup: "cuadriceps", secondaryGroups: ["gluteo"], equipment: "mancuerna" },
  { name: "Búlgaras", muscleGroup: "cuadriceps", secondaryGroups: ["gluteo"], equipment: "mancuerna" },
  { name: "Hip thrust", muscleGroup: "gluteo", secondaryGroups: ["femoral"], equipment: "barra" },
  { name: "Peso muerto piernas rígidas", muscleGroup: "femoral", secondaryGroups: ["gluteo"], equipment: "barra" },
  { name: "Elevación de gemelos de pie", muscleGroup: "gemelo", equipment: "maquina" },
  { name: "Elevación de gemelos sentado", muscleGroup: "gemelo", equipment: "maquina" },
  { name: "Sentadilla goblet", muscleGroup: "cuadriceps", equipment: "mancuerna" },
  { name: "Abductores en máquina", muscleGroup: "gluteo", equipment: "maquina" },

  // Core
  { name: "Plancha", muscleGroup: "core", equipment: "peso corporal", isBodyweight: true },
  { name: "Crunch abdominal", muscleGroup: "core", equipment: "peso corporal", isBodyweight: true },
  { name: "Elevación de piernas colgado", muscleGroup: "core", equipment: "peso corporal", isBodyweight: true },
  { name: "Rueda abdominal", muscleGroup: "core", equipment: "otro" },
  { name: "Crunch en polea", muscleGroup: "core", equipment: "polea" },
  { name: "Russian twist", muscleGroup: "core", equipment: "otro" },
  { name: "Hollow hold", muscleGroup: "core", equipment: "peso corporal", isBodyweight: true },

  // Cuerpo completo / cardio
  { name: "Clean and press", muscleGroup: "cuerpo completo", equipment: "barra" },
  { name: "Kettlebell swing", muscleGroup: "cuerpo completo", secondaryGroups: ["gluteo", "femoral"], equipment: "kettlebell" },
  { name: "Burpees", muscleGroup: "cuerpo completo", equipment: "peso corporal", isBodyweight: true },
  { name: "Cinta de correr", muscleGroup: "cardio", equipment: "cardio", isCardio: true },
  { name: "Bicicleta estática", muscleGroup: "cardio", equipment: "cardio", isCardio: true },
  { name: "Elíptica", muscleGroup: "cardio", equipment: "cardio", isCardio: true },
  { name: "Remo ergómetro", muscleGroup: "cardio", equipment: "cardio", isCardio: true },
  { name: "Comba", muscleGroup: "cardio", equipment: "cardio", isCardio: true },
];
