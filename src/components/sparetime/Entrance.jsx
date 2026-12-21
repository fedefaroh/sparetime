import PixelWindowMark from "@/components/sparetime/PixelWindowMark";
import BufferRing from "@/components/sparetime/BufferRing";
import { BLUR_MS, BLUR_PX } from "@/lib/entrance-transition";

/**
 * First-visit entrance: the mark, the wordmark and one real button, on a field
 * that can be pressed anywhere. The visible button is the accessible control;
 * the surrounding surface is a convenience click target for the same action.
 * `phase` (idle | blur | buffer) blurs the whole field in place and, while
 * buffering, shows the sharp ring above it. The field extends 32px past the
 * screen (a multiple of the 8px stipple, so the pattern does not shift) so the
 * blurred edges stay clean.
 */
export default function Entrance({ onEnter, phase = "idle", head = 0 }) {
  const blurred = phase !== "idle";
  return (
    <div className="st-hand relative min-h-[100dvh] w-full overflow-hidden select-none" onClick={onEnter}>
      <div
        className="st-stipple absolute -inset-8 flex flex-col items-center justify-center px-14 py-24"
        style={{ filter: `blur(${blurred ? BLUR_PX : 0}px)`, transition: `filter ${BLUR_MS}ms ease-out` }}
      >
        <div className="st-fade-in flex flex-col items-center text-center">
          <PixelWindowMark size={64} className="text-[var(--st-ink)]" />
          <h1 className="st-wordmark mt-7">Sparetime</h1>
          <button type="button" className="st-enter-button st-hand mt-10">
            Press to enter
          </button>
        </div>
      </div>
      {phase === "buffer" ? <BufferRing head={head} /> : null}
      <p role="status" className="sr-only">
        {phase === "buffer" ? "Loading" : ""}
      </p>
    </div>
  );
}