import { useEffect, useRef } from "react";
import Wood from "@/components/sparetime/plot/Wood";
import { bearings } from "@/lib/plot-map";

const PLACES = [["play", "Play", "Esc"], ["pockets", "Pockets", "E"], ["goals", "Goals", "T"], ["guide", "Guide", "H"], ["map", "Map", "M"], ["settings", "Settings", "P"]];
const [WIDE, HIGH, SIDE] = [104, 16, 70]; // in its own dots, and how far round it shows each way

function drawCompass(ctx, w) {
  const { ticks, marks } = bearings(w);
  const put = (tone, x, y, a, b) => {
    ctx.fillStyle = tone;
    ctx.fillRect(Math.round(x), y, a, b);
  };
  const to = (at) => WIDE / 2 + (at / SIDE) * (WIDE / 2);
  ctx.clearRect(0, 0, WIDE, HIGH);
  ctx.font = "700 9px sans-serif";
  ctx.textAlign = "center";
  for (const { at, name } of ticks) {
    if (Math.abs(at) > SIDE) continue;
    if (name) {
      ctx.fillStyle = "#ffffff";
      ctx.fillText(name, Math.round(to(at)), 9);
    } else put("#8c8c8c", to(at), 5, 1, 3);
  }
  put("#5c5c5c", 0, 11, WIDE, 1);
  put("#ffffff", WIDE / 2 - 1, 12, 2, 4);
  for (const { at, what } of marks) { // something behind you waits at the end that's nearer
    const x = Math.max(4, Math.min(WIDE - 5, to(at)));
    if (what === "flag") [[0, 1, 1, 8], [1, 1, 5, 4]].forEach(([a, b, c, d]) => { put("#000000", x + a - 1, b - 1, c + 2, d + 2); put("#ffffff", x + a, b, c, d); });
    else if (what === "cottage") { put("#000000", x - 5, 0, 11, 10); [[0, 1], [1, 3], [2, 5], [3, 7]].forEach(([y, n]) => put("#ffffff", x - (n - 1) / 2, y + 1, n, 1)); put("#ffffff", x - 2, 5, 5, 4); put("#000000", x, 6, 1, 3); }
    else if (what === "bed") { put("#000000", x - 4, 2, 9, 7); put("#ffffff", x - 3, 3, 7, 5); put("#000000", x - 1, 3, 1, 5); } else { put("#000000", x - 4, 2, 8, 8); put("#ffffff", x - 3, 3, 6, 6); put("#000000", x - 1, 5, 2, 2); }
  }
}

/**
 * Everywhere in Plot, in one row over the picture: the game itself, and what goes with it. `open` is the one that's open. `showRef` is
 * given a way of turning the compass.
 */
export default function Rail({ w, open, clock, touching, shut, onOpen, showRef }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    showRef.current = () => drawCompass(ctx, w);
    showRef.current();
  }, [w, showRef]);
  return (
    <Wood className="st-plot-rail">
      <div className="st-plot-tabs" role="group" aria-label="Plot">
        {PLACES.map(([id, name, letter]) => (
          <button key={id} type="button" disabled={shut} aria-pressed={id === open} data-on={id === open ? "true" : undefined} data-tab={id} onMouseDown={(event) => event.preventDefault()} onClick={() => onOpen(id)} className="st-hand st-fuse">
            <span>{name}{touching ? null : <kbd aria-hidden="true">{letter}</kbd>}</span>
          </button>
        ))}
      </div>
      <div className="st-plot-dials">
        <div className="st-well"><canvas ref={ref} width={WIDE} height={HIGH} role="img" aria-label="Compass" /></div>
        <p>{clock}</p>
      </div>
    </Wood>
  );
}
