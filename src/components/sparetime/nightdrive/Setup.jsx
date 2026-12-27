import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { CarAbout, CarGrid } from "@/components/sparetime/nightdrive/CarGrid";
import Drivers from "@/components/sparetime/nightdrive/Drivers";
import Parts from "@/components/sparetime/nightdrive/Parts";
import Picture from "@/components/sparetime/nightdrive/Picture";
import RoadGrid from "@/components/sparetime/nightdrive/RoadGrid";
import { RuleChoices, SkyChoices } from "@/components/sparetime/nightdrive/SkyChoices";
import { carOf } from "@/lib/night-drive";
import { namesProblem } from "@/lib/night-drive-friends";
import { PACERS } from "@/lib/night-drive-pace";
import { findRoad, nameAt } from "@/lib/night-drive-roads";
import { bestOf, bestParts, timeText } from "@/lib/night-drive-saved";
import { TRAFFIC, WEATHERS, skyName } from "@/lib/night-drive-sky";

export const MODE_NAMES = { clock: "Against the Clock", friends: "With Friends", free: "Just Drive" };

/**
 * Everything there is to choose before setting off. Each part's tab says what it's set to, and the
 * picture shows it. `onChange` saves; `onDrive({ at })` goes.
 */
export default function Setup({ mode, drives, company, hasGhost, garage, mine, onGarage, onChange, onBack, onDrive }) {
  const free = mode === "free";
  const { road: roadId, time, weather, car: carId, rules, players, rounds } = drives;
  const [tab, setTab] = useState(mode === "friends" ? "drivers" : free ? "car" : "road");
  const [from, setFrom] = useState(0);
  const road = findRoad(roadId);
  const chosen = free && mine ? mine : carId;
  const car = carOf(chosen);
  const best = bestOf(drives, roadId, carId, weather);
  const parts = mode === "clock" ? bestParts(drives, roadId, carId, weather) : null;
  const together = parts?.reduce((sum, part) => sum + part, 0);
  const problem = mode === "friends" ? namesProblem(players) : null;
  const pacer = PACERS.find(({ id }) => id === company);
  const start = road.starts.includes(from) ? from : 0;
  const carTab = ["car", "Car", car.name];
  const tabs = [
    ...(free ? [carTab] : []),
    ["road", "Road", road.name],
    ["sky", "Sky", skyName(time, weather)],
    ...(mode === "friends" ? [["drivers", "Drivers", players.map(({ name }) => name.trim()).filter(Boolean).join(", ") || "Nobody yet"]] : free ? [] : [carTab]),
    ...(mode === "clock" ? [["beside", "Beside you", pacer?.name ?? (company === "best" ? "Your best" : "Nobody")]] : []),
    ...(mode === "free" ? [["rules", "The night", TRAFFIC.find(([id]) => id === rules.traffic)[1]]] : []),
  ];
  return (
    <section aria-label={MODE_NAMES[mode]} className="mx-auto min-h-[calc(100dvh-11rem)] w-full max-w-[46rem] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="min-w-0 text-center text-[15px] font-semibold">{MODE_NAMES[mode]}</h2>
        <button type="button" disabled={Boolean(problem)} onClick={() => onDrive({ at: start })} className="st-hand st-button st-button-primary min-w-[6rem]">Drive</button>
      </div>
      <Picture car={mode === "friends" ? players[0].car : chosen} road={tab === "car" ? null : roadId} at={tab === "rules" ? start : null} time={time} weather={weather} />
      {mode === "clock" ? (
        <div className="space-y-2 border-y border-[var(--st-line)] py-3">
          <h3 className="text-[15px] font-semibold">Your best here<span className="font-normal text-[var(--st-ink-soft)]">, {car.name}, {WEATHERS.find(({ id }) => id === weather).name.toLowerCase()}</span></h3>
          <Parts road={roadId} times={parts} whole={best?.time} />
          {best && together < best.time ? <p className="text-[15px]">Your best parts together make {timeText(together)}.</p> : null}
        </div>
      ) : null}
      <div role="tablist" aria-label="What to choose" className={`grid grid-cols-2 gap-2 ${tabs.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
        {tabs.map(([id, label, value]) => (
          <button key={id} type="button" role="tab" id={`night-tab-${id}`} aria-selected={tab === id} aria-controls="night-panel" onClick={() => setTab(id)} className={`st-hand min-h-[3.25rem] min-w-0 rounded-[var(--st-radius)] border px-3 py-1.5 text-left ${tab === id ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}>
            <span className="block text-sm font-normal text-[var(--st-ink-soft)]">{label}</span>
            <span className="block truncate text-[15px] font-semibold">{value}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="night-panel" aria-labelledby={`night-tab-${tab}`} className="space-y-4">
        {tab === "road" ? (
          <>
            <p className="text-[15px]">{road.about}</p>
            <RoadGrid value={roadId} drives={drives} onChange={(id) => onChange({ road: id })} />
          </>
        ) : null}
        {tab === "sky" ? <SkyChoices time={time} weather={weather} onChange={onChange} /> : null}
        {tab === "car" ? (
          <>
            <CarGrid label={free ? "The six" : "Car"} value={chosen === mine ? null : carId} onChange={(id) => onChange(free ? { car: id, built: null } : { car: id })} />
            {free ? (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h3 className="text-[15px] font-semibold">From your Garage</h3>
                <button type="button" onClick={() => onGarage()} className="st-hand st-button">{garage.length ? "Open the Garage" : "Build a car"}</button>
              </div>
            ) : null}
            {free && garage.length ? <CarGrid label="From your Garage" cars={garage} value={mine?.id} onChange={(id) => onChange({ built: id })} /> : null}
            {free && !garage.length ? <p className="text-[15px] text-[var(--st-ink-soft)]">Make a car of your own from parts. It’s only for Just Drive.</p> : null}
            <CarAbout car={car} />
          </>
        ) : null}
        {tab === "beside" ? (
          <>
            <Choice label="Who’s out there with you" options={[...(hasGhost ? [["best", "Your best"]] : []), ...PACERS.map(({ id, name }) => [id, name]), ["nobody", "Nobody"]]} value={company} onChange={(id) => onChange({ beside: id })} />
            <p className="text-[15px] text-[var(--st-ink-soft)]">
              {pacer ? "They drive the same car as you, on the same road, in the same weather." : company === "best" ? `The drive that set ${timeText(best.time)}, exactly as you drove it.` : "Just you and the clock."} You can see through them, and drive through them too.
            </p>
          </>
        ) : null}
        {tab === "rules" ? (
          <>
            <Choice label="Set off from" options={road.starts.map((at) => [at, nameAt(road, at)])} value={start} onChange={setFrom} />
            <RuleChoices rules={rules} onChange={(part) => onChange({ rules: { ...rules, ...part } })} />
          </>
        ) : null}
        {tab === "drivers" ? <Drivers players={players} rounds={rounds} problem={problem} onPlayers={(next) => onChange({ players: next })} onRounds={(next) => onChange({ rounds: next })} /> : null}
      </div>
    </section>
  );
}
