import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { CarGrid, CarSide } from "@/components/sparetime/nightdrive/CarGrid";
import { CARS, CAR_LIST } from "@/lib/night-drive";
import { FEWEST, LONGEST_NAME, MOST_PLAYERS, ROUNDS } from "@/lib/night-drive-friends";

/** Who's driving, and in what. */
export default function Drivers({ players, rounds, problem, onPlayers, onRounds }) {
  const [open, setOpen] = useState(null); // whose car is being chosen
  const change = (index, part) => onPlayers(players.map((player, i) => (i === index ? { ...player, ...part } : player)));
  return (
    <div className="space-y-4">
      <p role="status" className="text-[15px]">{problem ?? "You take turns on this device. Everyone who’s been round is out there with you, name and all."}</p>
      <ul className="space-y-2">
        {players.map(({ name, car }, i) => (
          <li key={i} className="space-y-2 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={name}
                maxLength={LONGEST_NAME}
                autoComplete="off"
                aria-label={`Driver ${i + 1}’s name`}
                placeholder={`Driver ${i + 1}`}
                onChange={(event) => change(i, { name: event.target.value })}
                className="st-field min-h-[2.75rem] min-w-0 flex-1 basis-[8rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-base"
              />
              <button type="button" aria-expanded={open === i} aria-label={`Driver ${i + 1}’s car: ${CARS[car].name}`} onClick={() => setOpen(open === i ? null : i)} className={`st-hand st-button flex items-center gap-2 ${open === i ? "st-on" : ""}`}>
                <span className="block w-14"><CarSide car={CARS[car]} /></span>
                {CARS[car].name.replace("The ", "")}
              </button>
              {players.length > FEWEST ? <button type="button" aria-label={`Take out driver ${i + 1}`} onClick={() => { setOpen(null); onPlayers(players.filter((_, at) => at !== i)); }} className="st-hand st-button st-button-quiet">Remove</button> : null}
            </div>
            {open === i ? <CarGrid label={`Driver ${i + 1}’s car`} value={car} onChange={(id) => { change(i, { car: id }); setOpen(null); }} /> : null}
          </li>
        ))}
      </ul>
      {players.length < MOST_PLAYERS ? <button type="button" onClick={() => onPlayers([...players, { name: "", car: CAR_LIST[players.length].id }])} className="st-hand st-button">Add a driver</button> : null}
      <Choice label="How many goes" options={ROUNDS} value={rounds} onChange={onRounds} />
    </div>
  );
}
