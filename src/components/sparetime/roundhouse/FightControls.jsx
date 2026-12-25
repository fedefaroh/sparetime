const BASE = "st-hand st-button min-h-[3.25rem] select-none flex-col gap-0 px-1 leading-tight";
const noTouch = { touchAction: "none", WebkitTouchCallout: "none", WebkitUserSelect: "none" };

/** Buttons for fingers and mice, each showing its key. Two players share the keyboard instead. */
export default function FightControls({ game, disabled, friend, special, ready }) {
  if (friend) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p><span className="font-semibold">Player 1:</span> W A S D, then F strike, G throw, H special</p>
        <p><span className="font-semibold">Player 2:</span> arrows, then I strike, O throw, P special</p>
      </div>
    );
  }
  const button = (action, label, key, className = "") => (
    <button
      type="button"
      tabIndex={-1} // played with the keys shown, so Tab skips them
      disabled={disabled}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        game.hold(action, event.pointerId);
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerUp={(event) => game.letGo(event.pointerId)}
      onPointerCancel={(event) => game.letGo(event.pointerId)}
      onLostPointerCapture={(event) => game.letGo(event.pointerId)}
      onContextMenu={(event) => event.preventDefault()}
      style={noTouch}
      className={`${BASE} ${className}`}
    >
      <span>{label}</span>
      <span className="text-[13px] font-normal text-[var(--st-ink-soft)]">{key}</span>
    </button>
  );
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="grid grid-cols-2 gap-2">
        {button("up", "Jump", "Up")}
        {button("down", "Block", "Down")}
        {button("left", "Left", "←")}
        {button("right", "Right", "→")}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {button("strike", "Strike", "A")}
        {button("throw", "Throw", "S")}
        {button("special", special, "D", `col-span-2 ${ready ? "st-on" : ""}`)}
      </div>
    </div>
  );
}
