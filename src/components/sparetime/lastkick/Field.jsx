import { VIEW_H, VIEW_W } from "@/lib/lastkick-engine";

/**
 * The pitch. When focused: Left and Right arrows aim, holding Space charges and
 * releasing it kicks. Losing focus clears the charge without a kick.
 */
export default function Field({ game }) {
  const onKeyDown = (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      game.aim(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) game.charge("key");
    }
  };
  const onKeyUp = (event) => {
    if (event.code !== "Space") return;
    event.preventDefault();
    game.kick("key");
  };
  return (
    <div
      ref={game.fieldRef}
      tabIndex={0}
      role="application"
      aria-label="Pitch. Left and Right arrows aim. Hold Space to charge, release to kick."
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={game.cancel}
      className="block w-full select-none border border-[var(--st-border-strong)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--st-ink)]"
      style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
    >
      <canvas
        ref={game.canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        aria-hidden="true"
        className="block h-full w-full"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
}