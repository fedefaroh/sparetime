const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] px-1 text-[13px] active:opacity-75 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-sm";
const IDLE = "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]";
const ON = "st-on";

export default function ToolRow({ tool, onTool, canUndo, onUndo, onClear }) {
  return (
    <div className="grid w-full grid-cols-4 gap-1.5 sm:gap-2">
      {["pencil", "eraser"].map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={tool === name}
          onClick={() => onTool(name)}
          className={`${BUTTON} ${tool === name ? ON : IDLE}`}
        >
          {name === "pencil" ? "Pencil" : "Eraser"}
        </button>
      ))}
      <button type="button" disabled={!canUndo} onClick={onUndo} className={`${BUTTON} ${IDLE}`}>
        Undo
      </button>
      <button type="button" onClick={onClear} className={`${BUTTON} ${IDLE}`}>
        Clear
      </button>
    </div>
  );
}