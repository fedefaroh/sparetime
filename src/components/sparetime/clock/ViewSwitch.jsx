const VIEWS = [
  { id: "clock", label: "Clock" },
  { id: "timer", label: "Timer" },
  { id: "stopwatch", label: "Stopwatch" },
];

export default function ViewSwitch({ view, onChange, timerDone }) {
  return (
    <div role="group" aria-label="Clock views" className="grid grid-cols-3 gap-2">
      {VIEWS.map((item) => {
        const active = view === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={`st-hand flex min-h-[2.75rem] items-center justify-center gap-1.5 border border-[var(--st-ink)] px-1 text-[12px] active:translate-y-px ${
              active
                ? "bg-[var(--st-ink)] text-[var(--st-surface)]"
                : "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-2 w-2 shrink-0 border border-current ${active ? "bg-current" : ""}`}
            />
            {item.label}
            {item.id === "timer" && timerDone ? <span className="text-[10px]">(done)</span> : null}
          </button>
        );
      })}
    </div>
  );
}