import { CARS } from "@/lib/night-drive";
import { findRoad, nameAt } from "@/lib/night-drive-roads";
import { gapText, gapTo, partTimes, timeText } from "@/lib/night-drive-saved";
import { toBeat } from "@/lib/night-drive-trip";

/** The line under the time: how it stands against your own best, or your friends. */
function verdict({ drive, time, best, paused }, driver, beat) {
  if (driver) return beat ? `${driver} came home ${gapTo(time - beat.time, beat.who)}.` : `${driver} sets the time to beat.`;
  const name = CARS[drive.car].name.replace("The", "the");
  if (paused) return `You paused on the way, so this one doesn’t count.${best ? ` It’s ${gapTo(time - best.time, "your best")}.` : ""}`;
  if (!best) return `Your first time here in ${name}. That’s the one to beat.`;
  const gap = time - best.time;
  return gap < 0 ? `Your best here in ${name} yet, by ${(-gap / 1000).toFixed(1)}.` : gap === 0 ? `The same as your best in ${name}, exactly.` : `${gapTo(gap, "your best")} in ${name}.`;
}

/** How the time round went, part by part, next to whoever was to beat. */
export default function Finish({ trip, driver }) {
  const { drive, splits, time } = trip;
  const road = findRoad(drive.road);
  const beat = toBeat(trip);
  const parts = driver ? null : partTimes(drive.road, trip);
  // On your own it's how long each part took, next to your best there; with friends it's when each of you got to each place.
  const rows = parts ? [...parts.map((took, i) => [road.parts.names[i], took, trip.parts?.[i]]), ["The whole way", time, trip.best?.time]] : [...road.checks.map((at, i) => [nameAt(road, at), splits[i], beat?.splits?.[i]]), ["Home", time, beat?.time]];
  return (
    <>
      <p className="text-[15px]">{verdict(trip, driver, beat)}{!driver && trip.rivals[0] && beat.who !== "your best" ? ` ${gapTo(time - beat.time, beat.who)}.` : ""}</p>
      <table className="text-[15px] tabular-nums">
        <tbody>
          {rows.map(([place, at, before]) => (
            <tr key={place}>
              <th scope="row" className="pr-5 text-left font-normal text-[var(--st-ink-soft)]">{place}</th>
              <td className="text-right">{timeText(at)}</td>
              {parts ? trip.parts || trip.best ? <td className="pl-5 text-right">{before ? gapText(at - before) : ""}</td> : null : beat ? <td className="pl-5 text-right">{before ? gapText(at - before) : ""}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
