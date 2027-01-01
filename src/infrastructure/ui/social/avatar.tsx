import { cx } from "@/infrastructure/ui/format";

/** Inicial de la persona: no se suben fotos. */
export function Avatar({ name, large }: { name: string; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        "flex shrink-0 items-center justify-center rounded-full bg-ink-700 font-bold uppercase text-ink-100",
        large ? "h-16 w-16 text-2xl" : "h-10 w-10 text-sm",
      )}
    >
      {[...name][0]}
    </span>
  );
}
