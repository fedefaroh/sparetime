import { VIEW_H, VIEW_W } from "@/lib/mothlight-engine";

/**
 * The only element that takes flight input. Buttons and overlays are siblings,
 * never children, so Pause, Resume or Close can never count as a flight press.
 * touch-action is off here only; the rest of the window still scrolls.
 */
export default function Playfield({ canvasRef, fieldRef, field }) {
  return (
    <div
      ref={fieldRef}
      tabIndex={0}
      role="application"
      aria-label="Mothlight playfield. Hold to climb. Release to land. You can also hold Space."
      {...field}
      className="block w-full select-none border border-[var(--st-border-strong)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--st-ink)]"
      style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}`, touchAction: "none", WebkitTouchCallout: "none", cursor: "pointer" }}
    >
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        aria-hidden="true"
        className="block h-full w-full"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
}