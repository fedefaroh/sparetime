import { setMode } from "@/lib/pattern-store";

const MODES = [
  { id: "repeat", label: "Repeat" },
  { id: "mirror", label: "Mirror" },
  { id: "rotate", label: "Rotate" },
];

/** Arrangement choice. The selected mode shows a filled marker and inverted colors, not color alone. */
export default function ModeRow({ mode }) {
  return (
    <div role="radiogroup" aria-label="Arrangement" className="grid w-full grid-cols-3 gap-1.5 sm:gap-2">
      {MODES.map((item) => {
        const on = mode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setMode(item.id)}
            className={`st-hand inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 border border-[var(--st-ink)] px-1 text-[13px] active:translate-y-px sm:text-sm ${
              on
                ? "bg-[var(--st-ink)] text-[var(--st-surface)]"
                : "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-2.5 w-2.5 border border-current ${on ? "bg-current" : ""}`}
            />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}