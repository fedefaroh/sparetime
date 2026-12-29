import { useMemo } from "react";
import Choice from "@/components/sparetime/game/Choice";
import Notes from "@/components/sparetime/highstreet/Notes";
import Picture from "@/components/sparetime/highstreet/Picture";
import { createScene } from "@/hooks/useHighStreet";
import { createGame } from "@/lib/high-street-rules";
import { withNeighbour, withPeople } from "@/lib/high-street-saved";
import { NEIGHBOURS } from "@/lib/high-street-words";

const PEOPLE = [[1, "Only me"], [2, "2"], [3, "3"], [4, "4"]];
const MODES = [["nine", "Till Nine"], ["last", "Last One Standing"]];
const LENGTHS = {
  nine: [[12, "Short, 12 rounds"], [24, "Long, 24 rounds"]],
  last: [[12, "Short, about 35 rounds"], [24, "Long, about 75 rounds"]],
};
const HOW = {
  nine: "One day. The best street when it shuts has it, and nobody’s turned out.",
  last: "Day after day, until one of you is left. Run out of money and you’re out.",
};

/** A morning with half the shops taken, to look at before anybody's opened anything. */
export function aMorning() {
  const street = createGame({ seats: [{}] });
  ["barber", "bakery", "radio", "hats", "books", "clocks", "tea", "wash", "chips", "flowers", "toys", "tailor", "music", "inn"].forEach((id, i) => {
    street.shops[id] = { owner: i % 4, level: (i * 2) % 4 };
  });
  return street;
}

/** Before the street opens: who's playing, and for how long. `onBack` is there when a street's already begun. */
export default function Setup({ set, results, onSet, onOpen, onBack, onHow }) {
  const scene = useMemo(() => createScene(null), []);
  const idle = useMemo(aMorning, []);
  return (
    <section aria-label="High Street" className="st-street st-street-before">
      <div className="st-street-hour">
        <b>Nearly nine</b>
        <p>Two streets now, with the railway between them. Walk round, open shops, do them up, and charge whoever stops by.</p>
      </div>
      <Picture scene={scene} idle={idle} label="The town before it opens: High Street and Station Road, two rows of shops each, with the railway between them." />
      <div className="st-street-set">
        <div className="st-street-mode">
          <Choice label="Which way to play" options={MODES} value={set.mode} onChange={(mode) => onSet({ ...set, mode })} />
          <p className="text-[15px]">{HOW[set.mode]}</p>
        </div>
        <Choice label="People, on this one device" options={PEOPLE} value={set.people} onChange={(people) => onSet(withPeople(set, people))} />
        {set.people < 4 ? (
          <div role="group" aria-label="Neighbours" className="space-y-2">
            <p className="text-[15px] font-semibold">Neighbours</p>
            <div className="flex flex-wrap gap-2">
              {NEIGHBOURS.map((name) => (
                <button key={name} type="button" aria-pressed={set.near.includes(name)} onClick={() => onSet(withNeighbour(set, name))} className={`st-hand st-button ${set.near.includes(name) ? "st-on" : ""}`}>{name}</button>
              ))}
            </div>
          </div>
        ) : null}
        <Choice label="How long" options={LENGTHS[set.mode]} value={set.hours} onChange={(hours) => onSet({ ...set, hours })} />
        <div className="st-street-open">
          {onBack ? <button type="button" onClick={onBack} className="st-hand st-button st-button-primary">Back to your street</button> : null}
          <button type="button" onClick={onOpen} className={`st-hand st-button ${onBack ? "" : "st-button-primary"}`}>{onBack ? "Clear it and open a new one" : "Open the street"}</button>
          {results ? <p className="text-[15px]">{results}</p> : null}
        </div>
      </div>
      <Notes g={null} mode={set.mode} onHow={onHow} />
    </section>
  );
}
