const BENDS = [[-1, "Left"], [0, "Straight"], [1, "Right"]];

/** Aim, bend and kick. Kick charges while it is held and strikes when it is let go. */
export default function Controls({ canAct, charging, bends, bend, onAim, onBend, onCharge, onKick, onCancel }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_1.7fr_1fr] gap-2">
        <button type="button" aria-label="Aim left" disabled={!canAct} onClick={() => onAim(-1)} className="st-hand st-button px-1">Left</button>
        <button
          type="button"
          disabled={!canAct}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse" && event.button !== 0) return;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            onCharge();
          }}
          onPointerUp={onKick}
          onPointerCancel={onCancel}
          onContextMenu={(event) => event.preventDefault()}
          style={{ touchAction: "none", WebkitTouchCallout: "none" }}
          className="st-hand st-button st-button-primary select-none px-1"
        >
          {charging ? "Let go" : "Hold to kick"}
        </button>
        <button type="button" aria-label="Aim right" disabled={!canAct} onClick={() => onAim(1)} className="st-hand st-button px-1">Right</button>
      </div>
      {bends ? (
        <div role="group" aria-label="Bend" className="grid grid-cols-[auto_1fr_1.3fr_1fr] items-center gap-2">
          <span aria-hidden="true" className="text-sm">Bend</span>
          {BENDS.map(([value, name]) => (
            <button key={value} type="button" disabled={!canAct} aria-pressed={bend === value} onClick={() => onBend(value)} className={`st-hand st-button px-1 ${bend === value ? "st-on" : ""}`}>
              {name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
