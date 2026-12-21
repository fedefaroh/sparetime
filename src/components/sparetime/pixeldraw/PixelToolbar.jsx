const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-ink)] px-3 text-sm active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40";
const IDLE = "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]";
const ON = "bg-[var(--st-ink)] text-[var(--st-surface)]";

export default function PixelToolbar({ tool, onTool, canUndo, onUndo, onClear, onExport }) {
  return (
    <div className="grid w-full grid-cols-2 gap-2 window-wide:w-auto window-wide:min-w-[8rem] window-wide:grid-cols-1">
      <button type="button" aria-pressed={tool === "pencil"} onClick={() => onTool("pencil")} className={`${BUTTON} ${tool === "pencil" ? ON : IDLE}`}>
        Pencil
      </button>
      <button type="button" aria-pressed={tool === "eraser"} onClick={() => onTool("eraser")} className={`${BUTTON} ${tool === "eraser" ? ON : IDLE}`}>
        Eraser
      </button>
      <button type="button" disabled={!canUndo} onClick={onUndo} className={`${BUTTON} ${IDLE}`}>
        Undo
      </button>
      <button type="button" onClick={onClear} className={`${BUTTON} ${IDLE}`}>
        Clear
      </button>
      <button type="button" onClick={onExport} className={`${BUTTON} ${IDLE} col-span-2 window-wide:col-span-1`}>
        Export PNG
      </button>
    </div>
  );
}