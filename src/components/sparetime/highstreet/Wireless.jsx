import { useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import { switchSound } from "@/lib/game-sounds";
import { face, wireless } from "@/lib/high-street-draw";
import { isIn } from "@/lib/high-street-rules";
import { Who, clockWords, newsLine, ratesLine } from "@/lib/high-street-talk";

const set = wireless(), faces = new Map([["Radio", set]]);
/** Whoever's speaking, for beside what they say. */
export const faceOf = (name) => {
  if (!faces.has(name)) faces.set(name, face(name));
  return faces.get(name);
};
/** The set itself, where there's the room for it. */
export const WirelessSet = ({ plan }) => (plan.shape === "wide" && plan.front.w > 200 && plan.radio.h >= 34 ? <Drawn picture={set} /> : null);
/** Who's ahead, as far as money in hand goes. */
function ahead(g) {
  const seats = g.seats.map((seat, i) => ({ ...seat, i })).filter(isIn), most = Math.max(...seats.map(({ money }) => money)), top = seats.filter(({ money }) => money === most);
  if (top.length > 1) return `${top.length} of them have $${most} in hand, and nobody has more.`;
  const name = Who(g, top[0].i);
  return `${name} ${name === "You" ? "have" : "has"} the most in hand, $${most}.`;
}

/** The hour, and what's on the wireless. Each press turns it to something else: the news, the rates, and who's ahead. */
export default function Wireless({ g, plan, place, on }) {
  const [turn, setTurn] = useState({ to: 0, hour: g.hour });
  if (turn.hour !== g.hour) setTurn({ to: 0, hour: g.hour }); // the news, whenever there's new news
  const lines = [newsLine(g), ratesLine(g), g.over ? "" : ahead(g)].filter(Boolean);
  return (
    <button type="button" className="st-hand st-parade-radio" data-on={on || undefined} title="Turn the dial" style={place(plan.radio)} onClick={() => { switchSound(true); setTurn({ ...turn, to: turn.to + 1 }); }}>
      <WirelessSet plan={plan} />
      <span><b>{clockWords(g)}</b><span>{lines[turn.to % lines.length]}</span></span>
    </button>
  );
}
