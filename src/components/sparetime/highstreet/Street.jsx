import { useState } from "react";
import Front from "@/components/sparetime/highstreet/Front";
import Purses from "@/components/sparetime/highstreet/Purses";
import Talk from "@/components/sparetime/highstreet/Talk";
import Town from "@/components/sparetime/highstreet/Town";
import Wireless from "@/components/sparetime/highstreet/Wireless";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useHighStreet } from "@/hooks/useHighStreet";

/** One day on the street, from wherever it was left. While something's being read, only the town and the purses are left to see. */
export default function Street({ plan, place, game, reading, onKeep, onOver, onAgain, onSetup, onHow, onPlace, onBook, onTown }) {
  const { reduceMotion } = useSparetime();
  const { view, scene, fast, press, pressPlace, hurry } = useHighStreet(game, { still: reduceMotion, held: Boolean(reading), onKeep, onOver });
  const [said, setSaid] = useState(null), chat = said && said.id === view.id ? said : null; // whoever was spoken to, until something else happens
  const say = (words) => setSaid({ ...words, id: view.id });
  const point = (at) => {
    scene.hot = at;
    if (at !== null) scene.show(at);
  };
  // 1 to 9 press the choices in order.
  const onKeyDown = (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || !/^[1-9]$/.test(event.key)) return;
    const act = view.acts?.[Number(event.key) - 1];
    if (!act) return;
    event.preventDefault();
    press(act.value);
  };
  const wide = plan.shape === "wide", keys = wide ? [["Book", "The book", onTown], ["How", "How to play", onHow], ["New", "New street", onSetup]] : [["How", "How to play", onHow], ["New", "New street", onSetup]];
  return (
    <div data-street="" onKeyDown={onKeyDown} className="st-parade-street">
      <Town plan={plan} place={place} scene={scene} kept={reading?.place} onChoose={(at) => !reading && pressPlace(at)} onPlace={onPlace} label="The town: High Street and Station Road, two rows of shops each, with the railway between them, the town clock at one end and the bus stop at the other. Every place is listed in the book, under Town." />
      {plan.page && !wide ? null : <Purses g={game} table={view.table} winners={view.winners} style={place(plan.purses)} onBook={onBook} />}
      {plan.page ? null : (
        <>
          {plan.front ? <Front g={game} at={view.inside ?? game.seats[game.turn].at} job={view.job} width={plan.front.w * plan.scale} style={place(plan.front)} onYes={() => press(true)} onSay={say} /> : null}
          <Wireless g={game} plan={plan} place={place} on={view.radio} />
          <Talk g={game} plan={plan} place={place} view={view} fast={fast} chat={chat} onSay={say} onPress={press} onPoint={point} onHurry={hurry} onAgain={onAgain} onSetup={onSetup} />
        </>
      )}
      {plan.page && !wide ? null : plan.keys.map((box, i) => <div key={keys[i][0]} className="st-bench-keys" data-fill style={place(box)}><button type="button" aria-label={keys[i][1]} onClick={keys[i][2]} className="st-hand st-button">{keys[i][0]}</button></div>)}
      <p role="status" className="sr-only">{view.say}</p>
    </div>
  );
}
