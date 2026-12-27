import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { CarAbout, CarGrid } from "@/components/sparetime/nightdrive/CarGrid";
import Drivers from "@/components/sparetime/nightdrive/Drivers";
import Parts from "@/components/sparetime/nightdrive/Parts";
import Picture from "@/components/sparetime/nightdrive/Picture";
import RoadGrid from "@/components/sparetime/nightdrive/RoadGrid";
import { SkyGrid } from "@/components/sparetime/nightdrive/SkyChoices";
import Tabs from "@/components/sparetime/nightdrive/Tabs";
import { carOf } from "@/lib/night-drive";
import { namesProblem } from "@/lib/night-drive-friends";
import { PACERS } from "@/lib/night-drive-pace";
import { findRoad } from "@/lib/night-drive-roads";
import { bestOf, bestParts, timeText } from "@/lib/night-drive-saved";
import { WEATHERS, skyName } from "@/lib/night-drive-sky";

export const MODE_NAMES = { clock: "Against the Clock", friends: "With Friends", free: "Just Drive" };

/**
 * Everything there is to choose before setting off against the clock or with friends (Just Drive has its own).
 * Each part's tab says what it's set to, and the picture shows it. `onChange` saves; `onDrive` goes.
 */
export default function Setup({ mode, drives, company, hasGhost, onChange, onBack, onDrive }) {
  const { road: roadId, time, weather, car: carId, players, rounds } = drives;
  const friends = mode === "friends";
  const [tab, setTab] = useState(friends ? "drivers" : "road");
  const road = findRoad(roadId);
  const car = carOf(carId);
  const shown = friends ? players[0].car : carId;
  const best = bestOf(drives, roadId, carId, weather);
  const parts = friends ? null : bestParts(drives, roadId, carId, weather);
  const together = parts?.reduce((sum, part) => sum + part, 0);
  const problem = friends ? namesProblem(players) : null;
  const pacer = PACERS.find(({ id }) => id === company);
  const tabs = [
    ["road", "Road", road.name],
    ["sky", "Sky", skyName(time, weather)],
    ...(friends ? [["drivers", "Drivers", players.map(({ name }) => name.trim()).filter(Boolean).join(", ") || "Nobody yet"]]
      : [["car", "Car", car.name], ["beside", "Beside you", pacer?.name ?? (company === "best" ? "Your best" : "Nobody")]]),
  ];
  return (
    <section aria-label={MODE_NAMES[mode]} className="mx-auto min-h-[calc(100dvh-11rem)] w-full max-w-[46rem] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="min-w-0 text-center text-[15px] font-semibold">{MODE_NAMES[mode]}</h2>
        <button type="button" disabled={Boolean(problem)} onClick={onDrive} className="st-hand st-button st-button-primary min-w-[6rem]">Drive</button>
      </div>
      <Picture car={shown} road={tab === "car" ? null : roadId} time={time} weather={weather} />
      {friends ? null : (
        <div className="space-y-2 border-y border-[var(--st-line)] py-3">
          <h3 className="text-[15px] font-semibold">Your best here<span className="font-normal text-[var(--st-ink-soft)]">, {car.name}, {WEATHERS.find(({ id }) => id === weather).name.toLowerCase()}</span></h3>
          <Parts road={roadId} times={parts} whole={best?.time} />
          {best && together < best.time ? <p className="text-[15px]">Your best parts together make {timeText(together)}.</p> : null}
        </div>
      )}
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div role="tabpanel" id="night-panel" aria-labelledby={`night-tab-${tab}`} className="space-y-4">
        {tab === "road" ? (
          <>
            <p className="text-[15px]">{road.about}</p>
            <RoadGrid drives={drives} car={shown} timed={!friends} onChange={(id) => onChange({ road: id })} />
          </>
        ) : null}
        {tab === "sky" ? <SkyGrid road={roadId} car={shown} time={time} weather={weather} onChange={onChange} /> : null}
        {tab === "car" ? (
          <>
            <CarGrid label="Car" value={carId} onChange={(id) => onChange({ car: id })} />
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
        {tab === "drivers" ? <Drivers players={players} rounds={rounds} problem={problem} onPlayers={(next) => onChange({ players: next })} onRounds={(next) => onChange({ rounds: next })} /> : null}
      </div>
    </section>
  );
}
