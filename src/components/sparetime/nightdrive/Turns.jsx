import Picture from "@/components/sparetime/nightdrive/Picture";
import { CARS } from "@/lib/night-drive";
import { nextTurn, standings } from "@/lib/night-drive-friends";
import { findRoad } from "@/lib/night-drive-roads";
import { gapText, timeText } from "@/lib/night-drive-saved";
import { skyName } from "@/lib/night-drive-sky";

/** Between goes with friends: whose it is now and how everyone stands, or how it all came out. */
export default function Turns({ match, onDrive, onAgain, onChange, onLeave }) {
  const { players, rounds, road, time, weather, turns } = match;
  const next = nextTurn(match);
  const order = standings(match);
  const [first, second] = order;
  const player = next ? players[next.player] : null;
  const title = player ? `${player.name}’s go` : first.time === null ? "Nobody got home" : first.time === second.time ? "A dead heat" : `${first.name} wins`;
  return (
    <section aria-label="With Friends" className="mx-auto w-full max-w-[46rem] space-y-4">
      <Picture car={(player ?? first).car} road={player ? road : null} time={time} weather={weather} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 aria-live="polite" className="font-display text-[1.5rem] leading-tight">{title}</h2>
          <p className="mt-1 text-[15px] text-[var(--st-ink-soft)]">
            {player ? `${CARS[player.car].name}. ` : ""}{findRoad(road).name}. {skyName(time, weather)}.{player && rounds > 1 ? ` Go ${next.round + 1} of ${rounds}.` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {player ? <button type="button" onClick={onDrive} className="st-hand st-button st-button-primary">Drive</button> : (
            <>
              <button type="button" onClick={onAgain} className="st-hand st-button st-button-primary">Same again</button>
              <button type="button" onClick={onChange} className="st-hand st-button">Change something</button>
            </>
          )}
          <button type="button" onClick={onLeave} className="st-hand st-button">Leave</button>
        </div>
      </div>
      {player && turns.length ? <p className="text-[15px]">Hand it to {player.name}. {first.time === null ? "Nobody’s got home yet." : `${timeText(first.time)} is the time to beat, by ${first.name}.`}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[15px] tabular-nums">
          <thead className="text-sm text-[var(--st-ink-soft)]">
            <tr className="border-b border-[var(--st-line)]">
              <th scope="col" className="py-2 pr-4 font-normal">Driver</th>
              {rounds > 1 ? Array.from({ length: rounds }, (_, i) => <th key={i} scope="col" className="px-2 py-2 text-right font-normal">Go {i + 1}</th>) : null}
              <th scope="col" className="px-2 py-2 text-right font-normal">Best</th>
              <th scope="col" className="py-2 pl-2 text-right font-normal">Gap</th>
            </tr>
          </thead>
          <tbody>
            {order.map(({ name, car, time: best, player: who }) => {
              const goes = turns.filter((turn) => turn.player === who);
              const shown = (turn) => (!turn ? "" : turn.time === null ? "No time" : timeText(turn.time));
              return (
                <tr key={name} className="border-b border-[var(--st-line)]">
                  <th scope="row" className="py-2 pr-4 font-semibold">{name}<span className="block text-sm font-normal text-[var(--st-ink-soft)]">{CARS[car].name}</span></th>
                  {rounds > 1 ? Array.from({ length: rounds }, (_, i) => <td key={i} className="px-2 py-2 text-right">{shown(goes[i])}</td>) : null}
                  <td className="px-2 py-2 text-right font-semibold">{best === null ? (goes.length ? "No time" : "") : timeText(best)}</td>
                  <td className="py-2 pl-2 text-right">{best !== null && best > first.time ? gapText(best - first.time) : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
