import { useEffect, useMemo, useRef, useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import Keeper from "@/components/sparetime/highstreet/Keeper";
import { ROOM, drawRoom } from "@/lib/high-street-rooms";
import { PLACES, dayOf, priceOf } from "@/lib/high-street-rules";
import { Light } from "@/lib/night-drive-light";

const ENOUGH = { open: 0.62, up: 0.8 }; // how far up a shutter, or across a front, is a yes

/** The shutter, with what it costs painted on it and a handle to pull it up by. */
function shutter(price) {
  const [w, h] = ROOM, p = new Light(w, h);
  p.rect(0, 0, w, h, (x, y) => (y % 9 === 0 ? 0.12 : y % 9 === 1 ? 0.72 : 0.5 - (y % 9) * 0.022));
  p.rect(0, h - 7, w, 7, 0.2); p.rect(0, h - 7, w, 1, 0.8);
  const digits = String(price), k = 6, from = Math.round((w - (digits.length * 4 + 4) * k) / 2);
  p.text((w - 23 * 5) / 2, 18, "TO LET", 0.97, 5);
  [3, 6, 7, 3, 6].forEach((row, y) => { for (let bit = 0; bit < 3; bit += 1) if (row & (4 >> bit)) p.rect(from + bit * k, 56 + y * k, k, k, 0.97); });
  p.text(from + 4 * k, 56, digits, 0.97, k);
  p.rect(w / 2 - 25, h - 24, 50, 12, 0.05); p.rect(w / 2 - 23, h - 22, 46, 8, 0.93); p.rect(w / 2 - 23, h - 16, 46, 2, 0.5);
  for (const x of [w / 2 - 44, w / 2 + 44]) for (let i = 0; i < 6; i += 1) p.rect(x - i, h - 24 + i, i * 2 + 1, 1, 0.93);
  return p;
}
const brush = (() => {
  const p = new Light(26, 60);
  p.rect(10, 26, 6, 32, 0.3); p.rect(11, 26, 2, 32, 0.6); p.rect(3, 16, 20, 11, 0.12); p.rect(4, 17, 18, 9, 0.7); p.rect(3, 0, 20, 17, 0.06); p.rect(4, 1, 18, 15, (x) => (x % 3 ? 0.97 : 0.75));
  return p;
})();

/**
 * Where you've stopped, with whoever keeps it. When you're asked about opening it the shutter comes down, and pulling it up by the
 * handle is a yes. When it's to be done up, brushing across it is. Letting go short of that is a no more than a no: it waits.
 * The rest of the time whoever keeps it can be talked to.
 */
export default function Front({ g, at, job, width, style, onYes, onSay }) {
  const { id } = PLACES[at], { owner = null, level = 0 } = g.shops[id] ?? {}, day = dayOf(g), kind = job?.open === id ? "open" : job?.up === id ? "up" : null;
  const after = useMemo(() => (kind === "up" ? drawRoom(id, { owner, level: level + 1 }, day) : null), [id, owner, level, day, kind]);
  const price = kind === "open" ? priceOf(g, id) : null, [lastPrice, setLastPrice] = useState(price);
  if (price !== null && price !== lastPrice) setLastPrice(price);
  const down = useMemo(() => (lastPrice === null ? null : shutter(lastPrice)), [lastPrice]);
  const [far, setFar] = useState(0), [held, setHeld] = useState(false), hand = useRef(null), boxRef = useRef(null);
  useEffect(() => { setFar(0); setHeld(false); hand.current = null; }, [kind, at]);
  const start = (event) => {
    if (!kind || event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hand.current = { y: event.clientY, x: event.clientX, from: far };
    setHeld(true);
  };
  const move = (event) => {
    if (!hand.current) return;
    const box = boxRef.current.getBoundingClientRect();
    setFar(kind === "open" ? Math.max(0, Math.min(1, hand.current.from + (hand.current.y - event.clientY) / box.height)) : Math.max(far, Math.min(1, (event.clientX - box.left) / box.width)));
  };
  const end = () => {
    if (!hand.current) return;
    hand.current = null;
    setHeld(false);
    if (far >= ENOUGH[kind]) { setFar(1); onYes(); } else if (kind === "open") setFar(0);
  };
  const lift = kind === "open" ? far : 1;
  return (
    <div ref={boxRef} className="st-parade-front" data-kind={kind ?? undefined} data-held={held || undefined} style={{ ...style, "--wide": `${width}px` }} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <Keeper g={g} at={at} still={Boolean(kind)} onSay={onSay} />
      {after ? <Drawn picture={after} className="st-parade-coat" style={{ clipPath: `inset(0 ${(1 - far) * 100}% 0 0)` }} /> : null}
      {after ? <Drawn picture={brush} className="st-parade-brush" style={{ left: `${Math.max(4, far * 100)}%` }} /> : null}
      {down ? <Drawn picture={down} className="st-parade-shutter" style={{ translate: `0 ${-lift * 101}%` }} /> : null}
    </div>
  );
}
