import { findRoad, nameAt } from "@/lib/night-drive-roads";
import { gapText, gapTo, timeText } from "@/lib/night-drive-saved";
import { toBeat } from "@/lib/night-drive-trip";

/** How a go with friends went: when you got to each place, next to whoever's to beat. */
export default function Finish({ trip, driver }) {
  const { drive, splits, time } = trip;
  const road = findRoad(drive.road);
  const beat = toBeat(trip);
  const rows = [...road.checks.map((at, i) => [nameAt(road, at), splits[i], beat?.splits?.[i]]), ["Home", time, beat?.time]];
  return (
    <>
      <p className="text-[15px]">{beat ? `${driver} came home ${gapTo(time - beat.time, beat.who)}.` : `${driver} sets the time to beat.`}</p>
      <table className="text-[15px] tabular-nums">
        <tbody>
          {rows.map(([place, at, before]) => (
            <tr key={place}>
              <th scope="row" className="pr-5 text-left font-normal text-[var(--st-ink-soft)]">{place}</th>
              <td className="text-right">{timeText(at)}</td>
              {beat ? <td className="pl-5 text-right">{before ? gapText(at - before) : ""}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
