import { useEffect, useRef, useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import { highStreetSound } from "@/lib/game-sounds";
import { Light } from "@/lib/night-drive-light";

const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
const TURNS = 7; // how many faces go by before they stop

const FACES = Object.fromEntries(Object.entries(PIPS).map(([value, pips]) => {
  const picture = new Light(22, 22);
  picture.rect(0, 0, 22, 22, 0.05);
  picture.rect(1, 1, 20, 20, 0.97);
  picture.rect(1, 19, 20, 2, 0.6);
  for (const [x, y] of pips) picture.rect(4 + x * 5.5, 4 + y * 5.5, 3, 3, 0.03);
  return [value, picture];
}));
const anyFace = () => 1 + Math.floor(Math.random() * 6);

/**
 * The two dice in their tray. What they'll show is already decided; with `tumble` they roll over to it, from wherever they were let go.
 * With `onThrow` they're waiting: press the tray, or pick them up and throw them.
 */
export default function Dice({ dice, tumble = false, onThrow = null }) {
  const [turns, setTurns] = useState(TURNS), [wasTumbling, setWas] = useState(false), rolling = turns < TURNS;
  const ref = useRef(null), hand = useRef(null), [held, setHeld] = useState(false);
  if (tumble !== wasTumbling) { setWas(tumble); if (tumble) setTurns(0); }
  useEffect(() => {
    if (!rolling) return undefined;
    const timer = setTimeout(() => {
      if (turns === TURNS - 1) highStreetSound("dice");
      setTurns(turns + 1);
    }, 65);
    return () => clearTimeout(timer);
  }, [rolling, turns]);
  const to = (dx, dy) => { ref.current.style.setProperty("--dx", `${dx}px`); ref.current.style.setProperty("--dy", `${dy}px`); };
  const grab = onThrow ? {
    type: "button", "data-act": "", "aria-label": "Roll the dice",
    onClick: () => { setHeld(false); hand.current = null; onThrow(); },
    onPointerDown: (event) => { if (event.button) return; event.currentTarget.setPointerCapture(event.pointerId); hand.current = [event.clientX, event.clientY]; to(0, 0); setHeld(true); },
    onPointerMove: (event) => { if (hand.current) to(event.clientX - hand.current[0], event.clientY - hand.current[1]); },
    onPointerCancel: () => { hand.current = null; to(0, 0); setHeld(false); },
  } : { role: "img", "aria-label": dice ? `${dice[0]} and ${dice[1]}` : "Two dice" };
  const Tray = onThrow ? "button" : "span";
  return (
    <Tray ref={ref} className={`st-parade-tray ${onThrow ? "st-hand" : ""}`} data-held={held || undefined} data-rolling={rolling || undefined} {...grab}>
      <span className="st-parade-dice">{[0, 1].map((i) => <Drawn key={i} picture={FACES[rolling ? anyFace() : dice?.[i] ?? [6, 1][i]]} />)}</span>
      {onThrow ? <b aria-hidden="true">Throw</b> : null}
    </Tray>
  );
}
