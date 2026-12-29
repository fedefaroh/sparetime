import { useMemo } from "react";
import Picture from "@/components/sparetime/highstreet/Picture";
import { aMorning } from "@/components/sparetime/highstreet/Setup";
import { createScene } from "@/hooks/useHighStreet";
import { setLine } from "@/lib/high-street-saved";

/** The first thing you see when there isn't a street begun: the town, what it's about, and a way straight in. */
export default function Welcome({ set, results, onOpen, onSetup, onHow, onPlace }) {
  const scene = useMemo(() => createScene(null), []);
  const idle = useMemo(aMorning, []);
  const { near } = set;
  const rivals = near.length ? ` ${near.length > 1 ? `${near.slice(0, -1).join(", ")} and ${near.at(-1)} have` : `${near[0]} has`} the same idea.` : "";
  return (
    <section aria-label="High Street" className="st-street st-street-before">
      <Picture scene={scene} idle={idle} banner onPlace={onPlace} label="The town before it opens: High Street and Station Road, with the railway between them, and a cloth banner over the line that says High Street." />
      <div className="st-street-welcome">
        <h3 className="font-display text-[1.375rem] leading-tight">Nearly nine, and the shops need opening</h3>
        <p>There are twenty-seven, and nobody has any yet. Walk round the town, open the ones you stop at, do them up, and charge whoever calls in.{rivals}</p>
        <div className="st-street-open">
          <button type="button" onClick={onOpen} className="st-hand st-button st-button-primary">Open the street</button>
          <button type="button" onClick={onHow} className="st-hand st-button">How to play</button>
          <button type="button" onClick={onSetup} className="st-hand st-button">Change who’s playing</button>
        </div>
        <p className="text-[15px]">{setLine(set)}{results ? ` ${results}` : ""}</p>
      </div>
    </section>
  );
}
