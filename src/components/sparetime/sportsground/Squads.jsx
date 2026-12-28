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
    <section aria-labelledby="st-sport-who" className="mt-6">
      <h3 id="st-sport-who" className="font-semibold">Who’s playing</h3>
      <p className="text-[15px] text-[var(--st-ink-soft)]">They all live in the valley. What they’re like there is what they’re like here.</p>
      <div className="st-sport-squads mt-3">
        {["Harbour", foe].map((side, team) => (
          <div key={side}>
            <h4 className="font-display text-[1.0625rem]">{side}</h4>
            <ul>
              {squads[team].map(({ name, about }, i) => (
                <li key={name} className="flex items-center gap-3.5 border-t border-[var(--st-line)] py-2">
                  <Person name={name} kit={kit(team, i)} />
                  <span className="w-14 shrink-0 font-semibold">{name}</span>
                  <span className="text-[15px]">{about}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
