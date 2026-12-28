import { useEffect, useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import { highStreetSound } from "@/lib/game-sounds";
import { Light } from "@/lib/night-drive-light";

const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
const TURNS = 7; // how many faces go by before they stop

const FACES = Object.fromEntries(Object.entries(PIPS).map(([value, pips]) => {
  const picture = new Light(22, 22);
  picture.rect(0, 0, 22, 22, 0.05);
  picture.rect(1, 1, 20, 20, 0.97);
  for (const [x, y] of pips) picture.rect(4 + x * 5.5, 4 + y * 5.5, 3, 3, 0.03);
  return [value, picture];
}));
const anyFace = () => 1 + Math.floor(Math.random() * 6);

/** The two dice. What they show is already decided; with `tumble` they roll over to it. */
export default function Dice({ dice, tumble = false }) {
  const [turns, setTurns] = useState(tumble ? 0 : TURNS);
  const rolling = turns < TURNS;
  useEffect(() => {
    if (!rolling) return undefined;
    const timer = setTimeout(() => {
      if (turns === TURNS - 1) highStreetSound("dice");
      setTurns(turns + 1);
    }, 65);
    return () => clearTimeout(timer);
  }, [rolling, turns]);
  return (
    <span role="img" aria-label={`${dice[0]} and ${dice[1]}`} className={`st-street-dice ${rolling ? "st-street-tumble" : ""}`}>
      {dice.map((die, i) => <Drawn key={i} picture={FACES[rolling ? anyFace() : die]} />)}
    </span>
  );
}
