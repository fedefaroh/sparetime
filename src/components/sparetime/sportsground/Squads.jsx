import { useEffect, useRef } from "react";
import { Light } from "@/lib/night-drive-light";
import { bust } from "@/lib/sports-ground-athletes";
import { SQUADS } from "@/lib/sports-ground-soccer";

const FACE = 72;

function Face({ name, team, keeper }) {
  const ref = useRef(null);
  useEffect(() => {
    const picture = new Light(FACE, FACE);
    bust(picture, name, team, keeper);
    picture.show(ref.current.getContext("2d"));
  }, [name, team, keeper]);
  return <canvas ref={ref} width={FACE} height={FACE} aria-hidden="true" className="h-16 w-16 shrink-0 rounded-[var(--st-radius)] bg-[#0d0d0d]" style={{ imageRendering: "pixelated" }} />;
}

/** The ten who are playing, and what each of them is like. */
export default function Squads() {
  return (
    <section aria-labelledby="st-sport-who" className="mt-6">
      <h3 id="st-sport-who" className="font-semibold">Who’s playing</h3>
      <p className="text-[15px] text-[var(--st-ink-soft)]">They all live in the valley. What they’re like there is what they’re like here.</p>
      <div className="st-sport-squads mt-3">
        {["Harbour", "Hill Farms"].map((side, team) => (
          <div key={side}>
            <h4 className="font-display text-[1.0625rem]">{side}</h4>
            <ul>
              {SQUADS[team].map(({ name, about }, i) => (
                <li key={name} className="flex items-center gap-3.5 border-t border-[var(--st-line)] py-2">
                  <Face name={name} team={team} keeper={i === 0} />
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
