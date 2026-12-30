import { useRef, useState } from "react";
import { nameOf } from "@/lib/cards-deck";
import { dropPlace, neighbour, sheetSpot } from "@/lib/cards-layout";

const BACK_SPOT = { window: 0, moths: 1, tide: 2, compass: 3 };
const STILL = 6; // px a press may wander before it is a drag
/** Where a card's face, or a back, is on the picture of the deck. */
export const faceOf = (card) => ({ backgroundPosition: sheetSpot(card).map((at) => `${at}%`).join(" ") });
export const backOf = (id) => ({ backgroundPosition: `${(BACK_SPOT[id] / 12) * 100}% 100%` });

/**
 * The card table. `layout` says where everything lies (cards-layout.js). `nameFor(item)` gives the
 * words for a card or empty place that can be pressed, or null; `dragFor(item)` gives
 * { cards, places } for one that can be dragged. Every card keeps its own element, so it slides
 * to wherever it goes next, and turns over when it's turned. While `dealing`, they come off the deck one by one.
 * `onPress` gives false for a card that can't go, which shakes its head, and `onMiss` is a press on the bare felt.
 * One stop for Tab; the arrow keys move around the table.
 */
export default function Table({ label, layout, back, picked = [], places = [], lifted = [], nameFor, onPress, onMiss, dragFor, onDrop, dealing = false }) {
  const tableRef = useRef(null);
  const drag = useRef(null);
  const dragged = useRef(false);
  const [held, setHeld] = useState(null); // what's in the hand: { cards, places }
  const [near, setNear] = useState([]); // the cards that would come with the one under the pointer
  const [no, setNo] = useState({ card: null, times: 0 });
  const [stop, setStop] = useState(null);
  const { wide, tall, slots, cards } = layout;
  const keyOf = (item) => (item.card === undefined ? item.pile : item.card);
  const tops = new Map(cards.map((item) => [item.pile, item.card])); // the last one given is on top
  const things = [...slots.filter(({ pile }) => !tops.has(pile)), ...cards].map((item) => ({ ...item, key: keyOf(item), name: nameFor(item) }));
  const pressable = things.filter(({ name }) => name).sort((a, b) => a.y - b.y || a.x - b.x);
  const tabStop = pressable.some(({ key }) => key === stop) ? stop : pressable[0]?.key;

  const move = (event) => {
    const now = drag.current;
    if (!now || event.pointerId !== now.pointer) return;
    const [dx, dy] = [event.clientX - now.x, event.clientY - now.y];
    if (!now.moving) {
      if (Math.hypot(dx, dy) < STILL) return;
      now.moving = true;
      setHeld({ cards: now.cards, places: now.places });
      setNear([]);
    }
    tableRef.current.style.setProperty("--dx", `${dx}px`);
    tableRef.current.style.setProperty("--dy", `${dy}px`);
  };
  const letGo = (event, drop) => {
    const now = drag.current;
    if (!now || event.pointerId !== now.pointer) return;
    drag.current = null;
    if (!now.moving) return;
    dragged.current = true; // the click that follows isn't a press
    setTimeout(() => { dragged.current = false; });
    setHeld(null);
    const unit = tableRef.current.clientWidth / wide;
    const place = drop && dropPlace(layout, now.places, now.item.x + (event.clientX - now.x) / unit, now.item.y + (event.clientY - now.y) / unit);
    if (place) onDrop(now.item, place);
  };
  const press = (item) => {
    if (dragged.current) return;
    const went = item.name ? onPress(item) : item.up ? false : null;
    if (went === false && item.card !== undefined) setNo(({ times }) => ({ card: item.card, times: times + 1 }));
  };
  const lit = held ? held.places : places;
  const order = dealing ? new Map(cards.filter(({ pile }) => pile !== "s" && pile !== "stock").sort((a, b) => a.index - b.index || a.x - b.x).map(({ card }, at) => [card, at])) : null;
  const from = slots.find(({ pile }) => pile === "s" || pile === "stock") ?? { x: wide / 2 - 0.5, y: tall };

  const props = (item) => ({
    type: "button",
    tabIndex: item.key === tabStop ? 0 : -1,
    "data-spot": item.key,
    onFocus: () => setStop(item.key),
    onClick: () => press(item),
    onKeyDown: (event) => {
      if (!event.key.startsWith("Arrow")) return;
      event.preventDefault();
      const next = neighbour(pressable, pressable.find(({ key }) => key === item.key) ?? item, event.key);
      if (next) tableRef.current.querySelector(`[data-spot="${next.key}"]`)?.focus({ preventScroll: true });
    },
  });

  return (
    <div ref={tableRef} role="group" aria-label={label} className="st-cards" data-dealing={dealing || undefined} onClick={(event) => (event.target === event.currentTarget && !dragged.current ? onMiss?.() : null)} style={{ "--card": 100 / (wide + 0.4), "--from-x": from.x + 0.2, "--from-y": from.y + 0.2 }}>
      {things.filter(({ card }) => card === undefined).map((item) => (
        <button key={item.key} {...props(item)} aria-hidden={item.name ? undefined : true} aria-label={item.name ?? undefined} className={`st-card-slot ${lit.includes(item.pile) ? "is-place" : ""}`} style={{ "--x": item.x + 0.2, "--y": item.y + 0.2 }}>
          {item.pile[0] === "f" ? "A" : item.pile[0] === "s" ? "↻" : ""}
        </button>
      ))}
      {things.filter(({ card }) => card !== undefined).sort((a, b) => a.card - b.card).map((item) => {
        const grip = dragFor?.(item) ?? null;
        const isHeld = held?.cards.includes(item.card) ?? false;
        return (
          <button
            key={item.card}
            {...props(item)}
            aria-hidden={item.name || item.up ? undefined : true}
            aria-label={item.name ?? (item.up ? nameOf(item.card) : undefined)}
            aria-disabled={!item.name && item.up ? true : undefined}
            aria-pressed={picked.includes(item.card) || undefined}
            onPointerDown={(event) => {
              if (!grip || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { ...grip, item, pointer: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
            }}
            onPointerEnter={(event) => { if (grip && event.pointerType === "mouse" && !drag.current) setNear(grip.cards); }}
            onPointerLeave={() => setNear([])}
            data-up={item.up || undefined}
            data-dealt={order?.has(item.card) || undefined}
            data-no={no.card === item.card ? (no.times % 2 ? "a" : "b") : undefined}
            onPointerMove={move}
            onPointerUp={(event) => letGo(event, true)}
            onPointerCancel={(event) => letGo(event, false)}
            className={`st-card ${item.name ? "st-hand" : ""} ${grip ? "can-drag" : ""} ${picked.includes(item.card) ? "is-picked" : ""} ${isHeld ? "is-held" : ""} ${near.includes(item.card) ? "is-near" : ""} ${lit.includes(item.pile) && tops.get(item.pile) === item.card ? "is-place" : ""}`}
            style={{ "--x": item.x + 0.2, "--y": item.y + 0.2, ...(order?.has(item.card) ? { "--turn": order.get(item.card) } : {}), zIndex: item.z + 1 + (isHeld ? 400 : lifted.includes(item.card) ? 200 : 0), ...(item.up ? faceOf(item.card) : backOf(back)) }}
          />
        );
      })}
    </div>
  );
}
