import { useEffect, useRef } from "react";
import { Light } from "@/lib/night-drive-light";
import { bust } from "@/lib/sports-ground-athletes";

const FACE = 72;

function Face({ name, kit }) {
  const ref = useRef(null);
  useEffect(() => {
    const picture = new Light(FACE, FACE);
    bust(picture, name, kit);
    picture.show(ref.current.getContext("2d"));
  }, [name, kit]);
  return <canvas ref={ref} width={FACE} height={FACE} aria-hidden="true" className="h-16 w-16 shrink-0 rounded-[var(--st-radius)] bg-[#0d0d0d]" style={{ imageRendering: "pixelated" }} />;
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
                  <Face name={name} kit={kit(team, i)} />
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
