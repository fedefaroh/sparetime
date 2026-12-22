import PixelWindowMark from "@/components/sparetime/PixelWindowMark";
import BufferRing from "@/components/sparetime/BufferRing";
import Rain from "@/components/sparetime/Rain";
import { BLUR_MS, BLUR_PX } from "@/lib/entrance-transition";

/**
 * The entrance: the dark display with slow rain, the mark, the wordmark, the
 * tagline and one real button. The whole surface can be pressed; the visible
 * button is the accessible control. `phase` (idle | blur | buffer) blurs
 * everything in place and, while buffering, shows the light ring above it.
 * The blurred layer extends 32px past the screen so its edges stay clean.
 * Timing is unchanged.
 */
export default function Entrance({ onEnter, phase = "idle", head = 0, reduceMotion = false }) {
  const blurred = phase !== "idle";
  return (
    <div
      className="st-hand st-display relative h-[100dvh] min-h-[22rem] w-full overflow-hidden select-none"
      data-reduce-motion={String(reduceMotion)}
      onClick={onEnter}
    >
      <div
        className="st-entrance-layer st-display absolute -inset-8 flex flex-col"
        style={{ filter: `blur(${blurred ? BLUR_PX : 0}px)`, transition: `filter ${BLUR_MS}ms ease-out` }}
      >
        <Rain falling={!reduceMotion} />
        <PixelWindowMark size={56} className="relative h-12 w-12 shrink-0 text-[var(--st-display-text)] sm:h-14 sm:w-14" />
        <div className="relative my-auto flex min-w-0 flex-col items-center gap-4 text-center sm:gap-5">
          <h1 className="st-display-xl st-entrance-wordmark">Sparetime</h1>
          <p className="text-base text-[var(--st-display-soft)] sm:text-lg">A quiet little computer for spare moments.</p>
          <button type="button" className="st-hand st-button st-button-display mt-2 px-6">
            Press to enter
          </button>
        </div>
      </div>
      {phase === "buffer" ? (
        <div style={{ "--st-ink": "var(--st-display-text)" }}>
          <BufferRing head={head} />
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {phase === "buffer" ? "Loading" : ""}
      </p>
    </div>
  );
}