import { useRef, useState } from "react";
import { LAMP, NONE, ROOM } from "@/lib/lamplight";

const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Row and column, the way someone would say them. */
export const spotName = (at, size) => `row ${Math.floor(at / size) + 1}, column ${(at % size) + 1}`;

/**
 * What's pressed in a house with its front off; the picture under it is lamp-house.js. Press a room for a lamp, again for a
 * mark, again to clear it. A lamp can also be dragged to another room, and the chalk drawn across several. With a mouse the
 * other button marks straight away; on a keyboard the arrows move, Space presses and X marks.
 */
export default function Rooms({ house, marks, look, chalk, locked, label, style, onPress, onMark, onPoint, onDown }) {
  const { size, plan } = house;
  const ref = useRef(null);
  const [stop, setStop] = useState(house.rooms[0]);
  const nameOf = (at) => {
    const spot = spotName(at, size);
    if (plan[at] !== ROOM) return `${plan[at] === "#" ? "Wall" : `Wall, ${plan[at]} ${plan[at] === "1" ? "lamp" : "lamps"} beside it${look.done.has(at) ? ", done" : look.over.has(at) ? ", too many" : ""}`}, ${spot}`;
    const state = marks[at] === LAMP ? (look.clashes.has(at) ? "Lamp, shining on another" : "Lamp") : `${look.lit.has(at) ? "Lit" : "Dark"}${marks[at] === NONE ? ", marked for no lamp" : ""}`;
    return `${state}, ${spot}`;
  };
  const onKeyDown = (event, at) => {
    const step = MOVES[event.key];
    if (step) {
      event.preventDefault();
      const [x, y] = [(at % size) + step[0], Math.floor(at / size) + step[1]];
      if (x >= 0 && y >= 0 && x < size && y < size) ref.current.children[y * size + x].focus({ preventScroll: true });
    } else if (event.key.toLowerCase() === "x" && !event.metaKey && !event.ctrlKey) onMark(at);
  };
  return (
    <div ref={ref} role="group" aria-label={label} className="st-lamp-rooms" data-chalk={chalk || undefined} style={{ ...style, gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${size}, minmax(0, 1fr))` }} onPointerLeave={() => onPoint(null)}>
      {[...plan].map((square, at) => {
        const wall = square !== ROOM;
        return (
          <button
            key={at}
            type="button"
            data-room={wall ? undefined : at}
            tabIndex={at === stop ? 0 : -1}
            aria-label={nameOf(at)}
            aria-disabled={wall || locked || undefined}
            onFocus={() => setStop(at)}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") onPoint(wall ? null : at); }}
            onPointerDown={(event) => (wall ? null : onDown(event, at))}
            onClick={() => (wall ? null : onPress(at))}
            onContextMenu={(event) => {
              event.preventDefault();
              if (!wall && event.nativeEvent.pointerType !== "touch") onMark(at);
            }}
            onKeyDown={(event) => onKeyDown(event, at)}
            className={`${wall ? "is-wall" : "st-hand"} ${marks[at] === LAMP && !locked ? "is-lamp" : ""}`}
          />
        );
      })}
    </div>
  );
}
