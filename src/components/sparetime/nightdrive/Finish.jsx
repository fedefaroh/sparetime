import { CARS } from "@/lib/night-drive";
import { findRoad, nameAt } from "@/lib/night-drive-roads";
import { gapText, timeText } from "@/lib/night-drive-saved";

/** How the time round went, part by part, against the best there was before it. */
export default function Finish({ trip }) {
  const { drive, splits, time, best } = trip;
  const road = findRoad(drive.road);
  const name = CARS[drive.car].name.replace("The", "the");
  const gap = best ? time - best.time : 0;
  const rows = [...road.checks.map((at, i) => [nameAt(road, at), splits[i], best?.splits?.[i]]), ["Home", time, best?.time]];
  return (
    <>
      <p className="text-[15px]">
        {!best ? `Your first time in ${name}. That’s the one to beat.` : gap < 0 ? `Your best in ${name} yet, by ${(-gap / 1000).toFixed(1)}.` : gap === 0 ? `The same as your best in ${name}, exactly.` : `${gapText(gap)} your best in ${name}.`}
      </p>
      <table className="text-[15px] tabular-nums">
        <tbody>
          {rows.map(([place, at, before]) => (
            <tr key={place}>
              <th scope="row" className="pr-5 text-left font-normal text-[var(--st-ink-soft)]">{place}</th>
              <td className="text-right">{timeText(at)}</td>
              {best ? <td className="pl-5 text-right">{before ? gapText(at - before) : ""}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
