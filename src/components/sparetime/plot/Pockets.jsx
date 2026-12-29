import { useEffect, useState } from "react";
import Panel from "@/components/sparetime/plot/Panel";
import Thing from "@/components/sparetime/plot/Thing";
import { M, MATS } from "@/lib/plot-land";
import { MAKES, canMake, hold, inHand, make } from "@/lib/plot-rules";
import { madeFrom, nameOf } from "@/lib/plot-words";

/** Everything you're carrying, and what can be made from it. */
export default function Pockets({ w, onBack }) {
  const [, changed] = useState(0);
  const [said, setSaid] = useState("");
  const again = () => changed((n) => n + 1);
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.repeat || (event.code !== "KeyE" && event.code !== "Escape")) return;
      event.preventDefault(); // Escape shuts your pockets, instead of closing the window
      event.stopPropagation();
      onBack();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onBack]);
  const holding = inHand(w);
  const things = Object.entries(w.have).filter(([, many]) => many > 0);
  const about = w.have[holding] > 0 ? MATS[M[holding]].about : "";
  return (
    <Panel title="Your pockets" wide actions={[{ label: "Back to it", onClick: onBack }]}>
      <h4 className="mt-2 text-[15px] font-semibold">{things.length ? "Press one to hold it" : "There’s nothing in them"}</h4>
      <div className="st-plot-things">
        {things.map(([id, many]) => (
          <button key={id} type="button" aria-pressed={id === holding} onClick={() => { hold(w, id); again(); }} className="st-hand">
            <Thing id={id} />
            {nameOf(id)} {many}
          </button>
        ))}
      </div>
      {about ? <p className="mt-2 text-[15px]">{about}</p> : null}
      <h4 className="mt-4 text-[15px] font-semibold">Make</h4>
      <div className="st-plot-makes">
        {MAKES.map((one) => {
          const [id, many] = one.gives;
          const can = canMake(w, one);
          return (
            <button key={id} type="button" aria-disabled={!can} onClick={() => { if (!make(w, one)) return; setSaid(`${nameOf(id)}: you’ve got ${w.have[id]}.`); again(); }} className="st-hand">
              <b>{nameOf(id)}, {many}</b>
              <span>from {madeFrom(one)}</span>
            </button>
          );
        })}
      </div>
      <p role="status" className="sr-only">{said}</p>
    </Panel>
  );
}
