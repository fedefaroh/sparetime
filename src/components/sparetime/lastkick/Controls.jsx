const BTN =
  "st-hand inline-flex min-h-[3rem] select-none items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-2 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75 disabled:cursor-not-allowed disabled:opacity-40";

/** Left, Kick and Right. Kick charges while held (pointer or Space) and kicks on release. */
export default function Controls({ game, canAct }) {
  const kickProps = {
    onPointerDown: (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      game.charge("pointer");
    },
    onPointerUp: () => game.kick("pointer"),
    onPointerCancel: game.cancel,
    onLostPointerCapture: game.cancel,
    onKeyDown: (event) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      if (!event.repeat) game.charge("key");
    },
    onKeyUp: (event) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      game.kick("key");
    },
    onBlur: game.cancel,
    onContextMenu: (event) => event.preventDefault(),
  };
  return (
    <div className="grid grid-cols-[1fr_1.7fr_1fr] gap-2">
      <button type="button" disabled={!canAct} onClick={() => game.aim(-1)} className={BTN}>
        Left
      </button>
      <button
        type="button"
        disabled={!canAct}
        {...kickProps}
        style={{ touchAction: "none", WebkitTouchCallout: "none" }}
        className={`${BTN} !bg-[var(--st-ink)] text-[var(--st-surface)]`}
      >
        {game.ui.charging ? "Release to kick" : "Hold to kick"}
      </button>
      <button type="button" disabled={!canAct} onClick={() => game.aim(1)} className={BTN}>
        Right
      </button>
    </div>
  );
}