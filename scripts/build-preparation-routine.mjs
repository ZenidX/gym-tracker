/**
 * Rutina «Preparación física»: dos tablas de fuerza de cuerpo entero, con sus
 * parejas y circuitos. Devuelve el cuerpo de POST /api/routines; los ejercicios
 * se resuelven por nombre exacto contra GET /api/exercises.
 */
import names from "../src/domain/services/catalog/exercise-names.json" with { type: "json" };

const yt = (id) => `https://www.youtube.com/watch?v=${id}`;

const WARMUP = [
  { text: "5 min suaves en cinta o bici (opcional)", url: "" },
  { text: "Gato-camello · 2 × 6", url: yt("6O75O4y8ebc") },
  { text: "Plancha lateral dinámica · 2 × 6 por lado", url: yt("xT9jxUItL_g") },
  { text: "Estiramiento dinámico de cadena posterior · 2 × 6", url: yt("PQOO0cS6HZU") },
  { text: "Abducción de cadera en extensión · 2 × 6 por lado", url: yt("E05-CldSiqs") },
  { text: "Zancada de psoas, 5 s en cada parada · 2 × 1", url: yt("Q4uBjzsoroA") },
  { text: "Band pull apart · 2 × 6", url: yt("bX7tPieIRVI") },
  { text: "Series de aproximación de los primeros ejercicios", url: yt("WVPaJsQz0j0") },
];

// [ejercicio, series, reps mín, reps máx, descanso, bloque, nota, vídeo, peso inicial]
const TABLE_1 = [
  ["Barbell Bench Press - Medium Grip", 4, 8, 10, 150, "", "", yt("wxiVByV1KWg")],
  ["Barbell Deadlift", 4, 10, 12, 150, "", "", yt("e6AOKnrwbjU")],
  ["Pendlay Row (Barbell)", 3, 8, 12, 0, "Pareja 1", "", yt("qxZKcO_pmJM")],
  ["Reverse Lunge (Barbell)", 3, 16, 20, 105, "Pareja 1", "Repeticiones en total: la mitad con cada pierna.", yt("m3U1mEXWzec")],
  ["Standing Military Press", 3, 6, 8, 0, "Pareja 2", "", "https://www.youtube.com/shorts/RUOh7B0B04Y"],
  ["Dead Bug", 3, 20, 20, 105, "Pareja 2", "Boca arriba, 10 por lado.", yt("UVH6c2qokDo")],
  ["Hammer Curls", 3, 10, 12, 0, "Pareja 3", "", "https://www.youtube.com/shorts/h2NbbodXCGc"],
  ["Leñador invertido con mancuerna", 3, 16, 20, 105, "Pareja 3", "En zancada, sin moverla. La mitad por cada lado.", yt("MG1QP5oEnpA"), 10],
];
const TABLE_2 = [
  ["Barbell Full Squat", 3, 8, 10, 135, "", "", yt("9qrgGdKCbt4")],
  ["Weighted Jump Squat", 3, 8, 10, 15, "Circuito 1", "Mancuernas ligeras. Tras un parón, cámbialos por gemelo de pie.", yt("RPnHTmUw_jk")],
  ["Landmine Squat and Press", 3, 8, 10, 15, "Circuito 1", "Zancada con press a un brazo. Repeticiones por lado.", yt("w1X7h8jXDdg")],
  ["Landmine Row", 3, 8, 10, 120, "Circuito 1", "Con toalla, agarre neutro.", yt("x5KbjgxNpbI")],
  ["Thruster (Barbell)", 3, 10, 12, 15, "Circuito 2", "", yt("fpltuSz4piA")],
  ["Bent-Arm Dumbbell Pullover", 3, 6, 8, 15, "Circuito 2", "", yt("JbpF-GVHYtI")],
  ["Side Bridge", 3, 15, 30, 15, "Circuito 2", "Apunta segundos por lado, no repeticiones.", yt("1sH17u6ATx8")],
  ["EZ-Bar Skullcrusher", 3, 10, 12, 120, "Circuito 2", "También vale con mancuernas.", yt("eAgM9cCFlPQ")],
];

export const NEW_EXERCISES = [
  { name: "Leñador invertido con mancuerna", muscleGroup: "core", equipment: "mancuerna" },
];

export function buildRoutine(idByName) {
  const day = (name, rows) => ({
    name,
    warmup: WARMUP,
    exercises: rows.map(([ex, sets, min, max, rest, block, note, video, weight]) => {
      const id = idByName[ex];
      if (!id) throw new Error(`No está en el catálogo: ${ex}`);
      return {
        exerciseId: id, name: names[ex] ?? ex, targetSets: sets, targetRepsMin: min, targetRepsMax: max,
        targetWeight: weight ?? null, restSec: rest, block, notes: [note, video].filter(Boolean).join(" "),
      };
    }),
  });
  return {
    name: "Preparación física",
    description:
      "Dos tablas y un día de carrera. Cada semana, algo más de peso o una repetición más, si completas todas las series.",
    includesRunning: true,
    days: [day("Tabla 1", TABLE_1), day("Tabla 2", TABLE_2)],
  };
}
