import { cx } from "@/infrastructure/ui/format";

const MODES = [
  { rounds: false, label: "Ejercicio a ejercicio" },
  { rounds: true, label: "Por vueltas" },
];

/** Cómo hacer un circuito: todas las series de cada ejercicio, o una de cada. */
export function CircuitMode({ rounds, onChange }: { rounds: boolean; onChange: (rounds: boolean) => void }) {
  return (
    <div role="group" aria-label="Cómo hacer el circuito" className="mt-2 inline-flex gap-1 rounded-xl bg-ink-850 p-1">
      {MODES.map((m) => (
        <button
          key={m.label}
          onClick={() => onChange(m.rounds)}
          aria-pressed={rounds === m.rounds}
          className={cx(
            "min-h-9 rounded-lg px-3 text-xs font-semibold",
            rounds === m.rounds ? "bg-ink-700 text-ink-100" : "text-ink-400 hover:text-ink-100",
          )}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
