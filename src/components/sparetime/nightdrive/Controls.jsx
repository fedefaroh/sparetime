import { useEffect, useState } from "react";
import PadControls from "@/components/sparetime/nightdrive/PadControls";

const CAPS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "space" };
// An arrow in nine rows of pixels, pointing up, and turned for the others.
const ARROW = "M4 1h1v1h1v1h1v1h1v1H6v4H3V5H1V4h1V3h1V2h1z";
const TURNS = { up: 0, right: 90, down: 180, left: 270 };

function Cap({ id, held }) {
  return (
    <span className={`st-night-cap st-night-cap-${id} ${held ? "st-night-cap-held" : ""}`}>
      {id === "space" ? "Space" : (
        <svg aria-hidden="true" viewBox="0 0 9 9" shapeRendering="crispEdges" style={{ transform: `rotate(${TURNS[id]}deg)` }}><path d={ARROW} fill="currentColor" /></svg>
      )}
    </span>
  );
}

/**
 * How to drive, in the dashboard's window. It opens before anybody's first drive, and from Pause after that. With keys it's the
 * keys themselves, which go down as you press them; with thumbs it's the two halves of the picture, where the thumbs go; and with a controller it's that.
 * `extras` are the other keys, [key, what it does, the same on a controller]. `onDone` puts it away, as the key under it does.
 */
export default function Controls({ title, extras, onDone }) {
  const [held, setHeld] = useState(() => new Set());
  useEffect(() => {
    const press = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "Escape" && event.type === "keydown") {
        event.preventDefault();
        event.stopPropagation();
        onDone();
        return;
      }
      const cap = CAPS[event.code];
      if (!cap) return;
      event.preventDefault(); // here to be tried, so Space presses nothing. Enter does
      setHeld((now) => {
        const next = new Set(now);
        if (event.type === "keydown") next.add(cap);
        else next.delete(cap);
        return next;
      });
    };
    const letGo = () => setHeld(new Set());
    window.addEventListener("keydown", press, true);
    window.addEventListener("keyup", press, true);
    window.addEventListener("blur", letGo);
    return () => {
      window.removeEventListener("keydown", press, true);
      window.removeEventListener("keyup", press, true);
      window.removeEventListener("blur", letGo);
    };
  }, [onDone]);
  const cap = (id) => <Cap id={id} held={held.has(id)} />;
  return (
    <>
      <h2>{title}</h2>
      <div className="st-with-keys w-full">
        <div className="st-night-keys">
          <dl className="st-night-keys-main">
            <div className="st-night-key-go"><dt>{cap("up")}<span className="sr-only">Up</span></dt><dd>Go</dd></div>
            <div className="st-night-key-steer">
              <dt>{cap("left")}{cap("down")}{cap("right")}<span className="sr-only">Left and Right</span></dt>
              <dd><span>Left</span><span>Brake</span><span>Right</span></dd>
            </div>
            <div className="st-night-key-hand"><dt>{cap("space")}</dt><dd>Handbrake<span>, for sharp bends</span></dd></div>
          </dl>
          <dl className="st-night-keys-more">
            {extras.map(([key, what]) => <div key={key}><dt>{key}</dt><dd>{what}</dd></div>)}
          </dl>
        </div>
      </div>
      <div className="st-with-thumbs w-full">
        <div className="st-night-thumbs">
          <p><b>Left thumb steers</b>Put it down anywhere on this side, and slide.</p>
          <p><b>Right thumb brakes</b>Hold it down. Stopped, keep holding to back up.</p>
        </div>
        <p className="mt-2 text-[15px]">The car goes by itself.</p>
      </div>
      <div className="st-with-pad w-full"><PadControls extras={extras} /></div>
    </>
  );
}
