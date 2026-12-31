import { useCallback, useEffect, useMemo, useRef } from "react";
import Picture from "@/components/sparetime/dice/Picture";
import Cut from "@/components/sparetime/home/Cut";
import { createLane } from "@/lib/lamp-lane";
import { HOUSES, PLACES } from "@/lib/lamplight-houses";
import { isBegun, isLit, litCount, nextDark } from "@/lib/lamplight-saved";

const SHORT = { cottages: "Cottages", street: "Street", farm: "Farm", hill: "Hill", hotel: "Hotel" };
const stateOf = (valley, house) => (isLit(valley, house.id) ? "lit" : isBegun(valley, house) ? "begun" : "");

/** One place in the valley with the power out. The lamplighter walks to whichever house is pointed at, and pressing it goes in. */
export default function Lane({ plan, place, here, valley, still, first, start: begin, onPlace, onOpen }) {
  const { scene, homes, scale } = plan, wide = plan.shape === "wide", total = litCount(valley), from = [first, begin].find((id) => here.houses.some((house) => house.id === id)) ?? here.houses.find(({ id }) => !isLit(valley, id))?.id ?? here.houses[0].id;
  const states = here.houses.map((house) => stateOf(valley, house)).join(), far = HOUSES.filter((house) => house.place !== here.id).map(({ id }) => (isLit(valley, id) ? 1 : 0)).join("");
  const start = useRef(from), rootRef = useRef(null);
  const lane = useMemo(() => {
    const now = states.split(",");
    return createLane(plan, { state: (id) => now[homes.findIndex((one) => one.id === id)], lights: [...far].map((one) => one === "1"), at: start.current });
  }, [plan, homes, states, far]);
  const point = (id) => { start.current = id; lane.go(id); };
  const paint = useCallback((target, time) => { lane.paint(target, time / 1000, still); return !still; }, [lane, still]);
  const lit = here.houses.filter(({ id }) => isLit(valley, id)).length, next = lit === 6 ? nextDark(valley, here.houses[5].id)?.place : null;
  useEffect(() => { if (first) rootRef.current.querySelector(`[data-home="${first}"]`)?.focus({ preventScroll: true }); }, [first]);
  return (
    <div ref={rootRef}>
      <div className="st-lamp-scene" style={place(scene)}><Picture key={still ? "still" : "moving"} box={scene} scale={scale} paint={paint} idle={12} still={still} /></div>
      <div role="group" aria-label={here.name}>
        {homes.map((home, i) => {
          const house = here.houses[i], state = stateOf(valley, house), { plate } = home;
          return (
            <button key={house.id} type="button" data-home={house.id} data-lit={state === "lit" || undefined} onClick={() => onOpen(house.id)} onPointerEnter={(event) => { if (event.pointerType === "mouse") point(house.id); }} onPointerDown={() => point(house.id)} onFocus={() => point(house.id)} className="st-hand st-lamp-home" style={place(home)}>
              <span style={{ position: "absolute", left: (plate.x - home.x) * scale, top: (plate.y + scene.y - home.y) * scale, width: plate.w * scale, height: plate.h * scale }}>{house.name}</span>
              {state ? <span className="sr-only">{state === "lit" ? ", lit" : ", begun"}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="st-lamp-says" style={place(plan.says)}>
        <p><Cut>{here.name}</Cut></p>
        <p role="status">{total === 30 ? "Every window in the valley is lit." : total === 0 && !first ? (wide ? "The power is out all over the valley. Press a house to go in and light it." : "The power is out. Press a house to go in.") : lit === 6 ? "All six are lit." : `${here.size} rooms by ${here.size}. ${total} of 30 houses lit.`}</p>
      </div>
      {PLACES.map(({ id, name, houses }, i) => {
        const bright = houses.map((house) => isLit(valley, house.id)), count = bright.filter(Boolean).length;
        return (
          <div key={id} className="st-bench-keys" data-fill style={place(plan.places[i])}>
            <button type="button" aria-pressed={id === here.id} data-next={id === next || undefined} aria-label={`${name}, ${count} of 6 lit`} onClick={() => onPlace(id)} className="st-hand st-button st-lamp-place">
              <span>{SHORT[id]}</span>
              <i aria-hidden="true">{bright.map((on, n) => <b key={n} data-lit={on || undefined} />)}</i>
            </button>
          </div>
        );
      })}
    </div>
  );
}
