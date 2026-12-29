const BENDS = [[-1, "Left"], [0, "Straight"], [1, "Right"]];

/** Aim, bend and kick. Kick charges while it is held and strikes when it is let go. */
export default function Controls({ canAct, charging, bends, bend, onAim, onBend, onCharge, onKick, onCancel }) {
  return (
    <>
      <div className="st-sport-aim">
        <button type="button" aria-label="Aim left" disabled={!canAct} onClick={() => onAim(-1)} className="st-hand">Left</button>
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
          className="st-hand st-sport-kicks"
        >
          {charging ? "Let go" : "Hold to kick"}
        </button>
        <button type="button" aria-label="Aim right" disabled={!canAct} onClick={() => onAim(1)} className="st-hand">Right</button>
      </div>
      {bends ? (
        <div role="group" aria-label="Bend" className="st-sport-bend">
          <span aria-hidden="true">Bend</span>
          {BENDS.map(([value, name]) => <button key={value} type="button" disabled={!canAct} aria-pressed={bend === value} onClick={() => onBend(value)} className="st-hand">{name}</button>)}
        </div>
      ) : null}
    </>
  );
}
