import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import BufferRing from "@/components/sparetime/BufferRing";
import MistedCover from "@/components/sparetime/entrance/MistedCover";
import MistedWindow from "@/components/sparetime/entrance/MistedWindow";
import { findAppStoreProgram } from "@/lib/app-catalog";
import { welcomeBack } from "@/lib/person";

// A few from the shelf, one of each kind of thing Sparetime has. Names and lines are the App Store's.
const SHOWN = ["chess", "pixel-draw", "radio", "mothlight", "notes", "falcon"].map(findAppStoreProgram);

// What Sparetime promises. Keep every line true.
const PROMISES = [
  ["Just open it", "Every program is free, and there’s nothing to sign up for."],
  ["What you make is yours", "Your notes, drawings and games are kept on this device."],
  ["It lets you go", "No feed, no streaks, no ads. Leave whenever you like, and it will be as you left it."],
];

/**
 * The entrance: Sparetime's window from outside, misted over, with the name written in the mist
 * and one button on the wall below. Further down, for someone new, a few apps under the same mist
 * and what Sparetime promises. Once the button is pressed (`phase` waking) only the dark window
 * frame is left, and the desktop takes over from exactly that picture (PaneReveal). The ring shows
 * only when the desktop is slow to get ready (`buffer`). `returning` welcomes someone who has been
 * here before, by `name` if they gave one.
 */
export default function Entrance({ onEnter, phase = "idle", head = 0, reduceMotion = false, returning = false, name = "" }) {
  const shelfRef = useRef(null);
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
  const lookAround = () => {
    shelfRef.current.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    shelfRef.current.focus({ preventScroll: true });
  };
  return (
    <main className="st-hand st-entrance" data-reduce-motion={String(reduceMotion)}>
      <div className="st-entrance-first">
        <h1 className="sr-only">Sparetime</h1>
        <MistedWindow moving={!reduceMotion} />
        <div className="st-entrance-wall">
          <p className="st-entrance-line">{returning ? welcomeBack(name) : "A quiet little computer for spare moments."}</p>
          <div className="st-entrance-ways">
            <button type="button" onClick={onEnter} className="st-hand st-button st-button-lit">
              Come in
            </button>
            <button type="button" onClick={lookAround} className="st-hand st-entrance-link">
              Look around first
            </button>
          </div>
        </div>
      </div>
      <section className="st-entrance-part" aria-labelledby="entrance-shelf">
        <h2 id="entrance-shelf" ref={shelfRef} tabIndex={-1} className="st-entrance-heading">
          What’s on the shelf
        </h2>
        <p className="st-entrance-soft">Small games, places to make things, and a few everyday tools. Wipe the glass to see each one.</p>
        <ul className="st-entrance-shelf">
          {SHOWN.map((app) => (
            <li key={app.id}>
              <Link to="/program/$programId" params={{ programId: "more-programs" }} search={{ app: app.id }} draggable={false} className="st-hand">
                <MistedCover src={app.cover} moving={!reduceMotion} />
                <span className="st-entrance-app">{app.name}</span>
                <span className="st-entrance-soft">{app.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="st-entrance-part st-entrance-promises" aria-label="What Sparetime promises">
        {PROMISES.map(([title, line]) => (
          <div key={title}>
            <h2>{title}</h2>
            <p className="st-entrance-soft">{line}</p>
          </div>
        ))}
      </section>
      <div className="st-entrance-part st-entrance-end">
        <p className="st-entrance-line">The kettle’s on.</p>
        <button type="button" onClick={onEnter} className="st-hand st-button st-button-lit">
          Come in
        </button>
      </div>
    </main>
  );
}
