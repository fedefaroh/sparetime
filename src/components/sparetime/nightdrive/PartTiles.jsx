import { useEffect, useMemo, useRef } from "react";
import { buildCar } from "@/lib/night-drive-garage";
import { Light } from "@/lib/night-drive-light";
import { drawPart } from "@/lib/night-drive-parts";

const [WIDTH, HEIGHT] = [118, 66];
const SMALL = ["springs", "charm"]; // drawn at just that size, and everything else twice as finely

/** A small picture, drawn by `draw(p)` whenever that changes, `fine` times as finely as the smallest. `after` waits that many turns, so a row of slow ones doesn't hold everything up. */
export function Tile({ draw, fine = 2, after = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    const show = () => {
      const p = new Light(WIDTH * fine, HEIGHT * fine);
      draw(p);
      p.show(ref.current.getContext("2d"));
    };
    if (!after) {
      show();
      return undefined;
    }
    const waiting = setTimeout(show, after * 24);
    return () => clearTimeout(waiting);
  }, [draw, fine, after]);
  return <canvas ref={ref} width={WIDTH * fine} height={HEIGHT * fine} aria-hidden="true" />;
}

/** A car from its plan, or one part of it up close. */
export function PartPicture({ plan, part }) {
  const draw = useMemo(() => {
    const car = buildCar({ id: 0, name: "", plan });
    return (p) => drawPart(p, car, part);
  }, [plan, part]);
  return <Tile draw={draw} fine={SMALL.includes(part) ? 1 : 2} />;
}

/** One of a row of pictures to choose from. */
export function Pick({ on, label = undefined, onClick, picture, children }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className="st-hand st-night-tile">
      {picture}
      {children ? <span>{children}</span> : null}
    </button>
  );
}

/** Everything that could go in one place on the car: each is your own car, wearing it. */
export default function PartTiles({ part, label, options, plan, onFit }) {
  const looks = useMemo(() => options.map(([id]) => ({ ...plan, [part]: id })), [options, plan, part]);
  return (
    <div role="group" aria-label={label} className="st-night-tiles" style={{ "--n": options.length, "--across": options.length === 3 || options.length > 4 ? 3 : 2 }}>
      {options.map(([id, words], i) => (
        <Pick key={`${part} ${id}`} on={plan[part] === id} onClick={() => onFit({ [part]: id }, part)} picture={<PartPicture plan={looks[i]} part={part} />}>{words}</Pick>
      ))}
    </div>
  );
}
