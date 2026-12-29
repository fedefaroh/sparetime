import { useCallback } from "react";
import Face from "@/components/sparetime/sportsground/Face";
import { bust } from "@/lib/sports-ground-athletes";

function Person({ name, kit }) {
  const draw = useCallback((picture) => bust(picture, name, kit), [name, kit]);
  return <Face draw={draw} />;
}

/** Who's playing, and what each of them is like. `kit(team, i)` is what they wear. */
export default function Squads({ foe, squads, kit }) {
  return (
    <>
      <p>They all live in the valley. What they’re like there is what they’re like here.</p>
      {["Harbour", foe].map((side, team) => (
        <section key={side} aria-label={side}>
          <h3>{side}</h3>
          <ul className="st-sport-people">
            {squads[team].map(({ name, about }, i) => <li key={name}><Person name={name} kit={kit(team, i)} /><b>{name}</b><span>{about}</span></li>)}
          </ul>
        </section>
      ))}
    </>
  );
}
