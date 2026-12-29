import BufferRing from "@/components/sparetime/BufferRing";
import MistedWindow from "@/components/sparetime/entrance/MistedWindow";
import { welcomeBack } from "@/lib/person";

/**
 * The entrance: Sparetime's window from outside, misted over, with the name written in the mist
 * and one button on the wall below. That is the whole page. Once the button is pressed (`phase` waking) the words
 * go and the window stays as it was left, for home to carry on from (useComingIn; `glassRef` is its canvas). The ring shows
 * only when the desktop is slow to get ready (`buffer`). `returning` welcomes someone who has been
 * here before, by `name` if they gave one.
 */
export default function Entrance({ onEnter, phase = "idle", head = 0, reduceMotion = false, returning = false, name = "", glassRef }) {
  const leaving = phase !== "idle";
  return (
    <main className="st-hand st-entrance" data-reduce-motion={String(reduceMotion)} data-leaving={leaving ? "true" : undefined}>
      <h1 className="sr-only">Sparetime</h1>
      <MistedWindow moving={!reduceMotion && !leaving} canvasRef={glassRef} />
      <div className="st-entrance-wall">
        <p className="st-entrance-line">{returning ? welcomeBack(name) : "A quiet little computer for spare moments."}</p>
        <button type="button" onClick={onEnter} className="st-hand st-button st-button-lit">
          Come in
        </button>
      </div>
      {phase === "buffer" ? (
        <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 bg-[var(--st-display)]" style={{ "--st-ink": "var(--st-display-text)" }}>
          <BufferRing head={head} />
        </div>
      ) : null}
      <p role="status" className="sr-only">{phase === "buffer" ? "Loading" : ""}</p>
    </main>
  );
}
