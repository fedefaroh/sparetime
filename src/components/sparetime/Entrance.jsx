import PixelWindowMark from "@/components/sparetime/PixelWindowMark";
import BufferRing from "@/components/sparetime/BufferRing";
import Rain from "@/components/sparetime/Rain";
import { BLUR_MS, BLUR_PX } from "@/lib/entrance-transition";

/**
 * The entrance: the Sparetime casing and its dark display with slow rain, the
 * mark and the wordmark, then a line and one real button below. The whole
 * surface can be pressed; the visible button is the accessible control.
 * `phase` (idle | blur | buffer) blurs everything in place and, while
 * buffering, shows the light ring above it. The blurred layer extends 32px
 * past the screen so its edges stay clean. Timing is unchanged.
 */
export default function Entrance({ onEnter, phase = "idle", head = 0, reduceMotion = false }) {
  const blurred = phase !== "idle";
  return (
    <div
      className="st-hand relative h-[100dvh] min-h-[22rem] w-full overflow-hidden bg-[var(--st-casing)] select-none"
      data-reduce-motion={String(reduceMotion)}
      onClick={onEnter}
    >
      <div
        className="st-entrance-layer absolute -inset-8 flex flex-col gap-3"
        style={{ filter: `blur(${blurred ? BLUR_PX : 0}px)`, transition: `filter ${BLUR_MS}ms ease-out` }}
      >
        <div className="st-display relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden p-[clamp(16px,3vw,40px)]">
          <Rain falling={!reduceMotion} />
          <PixelWindowMark size={140} className="relative h-[clamp(72px,9vw,140px)] w-[clamp(72px,9vw,140px)] text-[var(--st-display-text)]" />
          <h1 className="st-display-xl st-entrance-wordmark relative">Sparetime</h1>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-base text-[var(--st-ink-soft)]">A quiet little computer for spare moments.</p>
          <button type="button" className="st-hand st-button st-button-primary w-full sm:w-auto">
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