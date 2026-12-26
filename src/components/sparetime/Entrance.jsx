import PixelWindowMark from "@/components/sparetime/PixelWindowMark";
import BufferRing from "@/components/sparetime/BufferRing";
import Rain from "@/components/sparetime/Rain";
import { welcomeBack } from "@/lib/person";

/**
 * The entrance: the dark display with slow rain, the mark, the wordmark, one line and
 * one real button. The whole surface can be pressed; the visible button is the
 * accessible control. Once pressed (`phase` waking) only the dark window frame is left,
 * and the desktop takes over from exactly that picture (PaneReveal). The ring shows
 * only when the desktop is slow to get ready (`buffer`). `returning` welcomes someone
 * who has been here before, by `name` if they gave one.
 */
export default function Entrance({ onEnter, phase = "idle", head = 0, reduceMotion = false, returning = false, name = "" }) {
  if (phase !== "idle") {
    return (
      <div className="st-display relative h-[100dvh] w-full">
        <div aria-hidden="true" className="st-panes">
          <i className="st-panes-upright" />
          <i className="st-panes-bar" />
        </div>
        {phase === "buffer" ? (
          <div className="absolute left-1/2 top-1/2 z-[70] h-24 w-24 -translate-x-1/2 -translate-y-1/2 bg-[var(--st-display)]" style={{ "--st-ink": "var(--st-display-text)" }}>
            <BufferRing head={head} />
          </div>
        ) : null}
        <p role="status" className="sr-only">
          {phase === "buffer" ? "Loading" : ""}
        </p>
      </div>
    );
  }
  return (
    <main
      className="st-hand st-display st-entrance relative h-[100dvh] min-h-[22rem] w-full overflow-hidden select-none"
      data-reduce-motion={String(reduceMotion)}
      onClick={onEnter}
    >
      <Rain falling={!reduceMotion} />
      <div className="relative flex h-full min-w-0 flex-col items-center justify-center gap-4 text-center sm:gap-5">
        <PixelWindowMark size={72} className="h-14 w-14 shrink-0 text-[var(--st-display-text)] sm:h-[72px] sm:w-[72px]" />
        <h1 className="st-display-xl st-entrance-wordmark">Sparetime</h1>
        <p className="text-base text-[var(--st-display-soft)] sm:text-lg">{returning ? welcomeBack(name) : "A quiet little computer for spare moments."}</p>
        <button type="button" className="st-hand st-button st-button-display mt-2 bg-[var(--st-display)] px-6">
          {returning ? "Come in" : "Press to enter"}
        </button>
      </div>
    </main>
  );
}
