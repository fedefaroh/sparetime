import { useState } from "react";
import { CarGrid } from "@/components/sparetime/nightdrive/CarGrid";
import Ready, { TrayTop } from "@/components/sparetime/nightdrive/Ready";
import RoadGrid, { OwnRoads } from "@/components/sparetime/nightdrive/RoadGrid";
import { RuleChoices, ShownChoice, SkyChoices } from "@/components/sparetime/nightdrive/SkyChoices";
import ViewButton from "@/components/sparetime/nightdrive/View";
import { carOf } from "@/lib/night-drive";
import { LONGEST_NIGHT_NAME, MOST_NIGHTS, changeNight, elsewhere, keepNight, leftWords, sameNight, tidyNightName } from "@/lib/night-drive-nights";
import { findRoad, milesRound, nameAt } from "@/lib/night-drive-roads";
import { TRAFFIC, WEATHERS, skyName } from "@/lib/night-drive-sky";
import { sameOwn, wayId } from "@/lib/night-drive-table";

const FIRST = 6; // kept nights shown before you ask for the rest
const inside = (name) => name.replace(/^The/, "the");
const yours = (list) => (list.length ? `Yours, ${list.length}` : "Yours");

/** Whether tonight is one you kept: keep it, or call it something and let it go. */
function Keeping({ night, full, onKeep, onRename, onLetGo }) {
  const [name, setName] = useState(night?.name ?? "");
  if (!night) return full ? <p className="text-sm text-[var(--st-ink-soft)]">You’ve kept {MOST_NIGHTS}. Let one go to keep another.</p> : <button type="button" onClick={onKeep} className="st-hand st-button">Keep this one</button>;
  return (
    <>
      <input
        type="text"
        aria-label="What this night is called"
        value={name}
        maxLength={LONGEST_NIGHT_NAME}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => (tidyNightName(name) ? onRename(tidyNightName(name)) : setName(night.name))}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        className="min-h-[2.75rem] min-w-0 flex-1 basis-[10rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-base sm:max-w-[16rem]"
      />
      <button type="button" onClick={onLetGo} className="st-hand st-button">Let it go</button>
    </>
  );
}

/**
 * Getting ready in Just Drive. It opens as you last had it, so Drive is all there is to press; everything else can be
 * changed, and the picture shows it. `tray` is the one to open with, or null. `mine` is the car from the Garage that's
 * chosen, or null, and `left` the drive you left part of the way round, or null. `roads` are the ones you've saved in
 * the Road Maker. `working` says whether anything isn't saved yet, { cars, roads }.
 */
export default function JustDrive({ drives, nights, left, garage, roads, working, mine, tray = null, news, onChange, onNights, onCarryOn, onGarage, onRoads, onBack, onDrive }) {
  const { road, own, back, start, time, weather, car: carId, rules } = drives;
  const [open, setOpen] = useState(tray);
  const [cars, setCars] = useState(mine ? "yours" : "six");
  const [ways, setWays] = useState(own ? "yours" : "six");
  const [all, setAll] = useState(false);
  const [gone, setGone] = useState(null); // the night that was just let go
  const way = findRoad(wayId(drives));
  const still = !own || roads.some((one) => sameOwn(one, own));
  const chosen = mine ?? carId;
  const car = carOf(chosen);
  const night = sameNight(nights, drives);
  const change = (part) => {
    setGone(null);
    onChange(part);
  };
  const carIn = ({ built, car: usual }) => garage.find(({ id }) => id === built) ?? usual;
  const goTo = (each) => {
    const taken = carIn(each);
    change({ road: each.road, own: each.own, back: each.back, start: each.start, time: each.time, weather: each.weather, car: each.car, built: typeof taken === "string" ? null : taken.id, rules: each.rules });
    setCars(typeof taken === "string" ? "six" : "yours");
    setWays(each.own ? "yours" : "six");
  };
  const cells = [
    ["car", "Car", car.name, car.kind],
    ["road", "Road", way.name, still ? `${milesRound(way)} miles round` : "As it was the night you kept it"],
    ["sky", "Sky", skyName(time, weather), WEATHERS.find(({ id }) => id === weather).about],
    ["rules", "The road tonight", TRAFFIC.find(([id]) => id === rules.traffic)[1], "Other cars, grip and gravity"],
    ["nights", "Nights you kept", night ? night.name : nights.length ? `${nights.length} kept` : "None yet", night ? "Tonight is one of them" : "Each comes back just as it was"],
  ];

  const carTray = () => (
    <>
      <TrayTop halves={[["six", "The six"], ["yours", yours(garage)]]} value={cars} onChange={setCars} says={cars === "yours" && !garage.length ? (working.cars ? "There’s one in the Garage you haven’t saved yet." : "Nothing here yet. Build a car from parts and it’ll be here to drive.") : <><b className="font-semibold">{car.name}.</b> {car.kind}.{cars === "yours" && working.cars ? " There’s one in the Garage you haven’t saved yet." : ""}</>}>
        <button type="button" onClick={onGarage} className="st-hand st-button">{garage.length || working.cars ? "Open the Garage" : "Build a car"}</button>
      </TrayTop>
      {cars === "six" ? <CarGrid label="The six" value={mine ? null : carId} onChange={(id) => change({ car: id, built: null })} /> : garage.length ? <CarGrid label="From your Garage" cars={garage} value={mine?.id} onChange={(id) => change({ built: id })} /> : null}
    </>
  );
  const roadTray = () => (
    <>
      <TrayTop halves={[["six", "The six"], ["yours", yours(roads)]]} value={ways} onChange={setWays} says={ways === "yours" && !roads.length && !own ? (working.roads ? "There’s one in the Road Maker you haven’t saved yet." : "Nothing here yet. Make a road from pieces and it’ll be here to drive.") : <><b className="font-semibold">{way.name}.</b> {still ? `${way.kind ? `${way.kind}. ` : ""}${milesRound(way)} miles round.` : "As it was the night you kept it."}{ways === "yours" && working.roads ? " There’s one in the Road Maker you haven’t saved yet." : ""}</>}>
        <button type="button" onClick={onRoads} className="st-hand st-button">{roads.length || working.roads ? "Open the Road Maker" : "Make a road"}</button>
      </TrayTop>
      {ways === "six" ? <RoadGrid drives={drives} car={chosen} value={own ? null : road} onChange={(id) => change({ road: id, own: null, start: 0 })} /> : roads.length ? <OwnRoads roads={roads} value={own} time={time} weather={weather} car={chosen} onChange={(one) => change({ own: one, start: 0 })} /> : null}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div role="group" aria-label="Set off from" className="flex flex-wrap items-center gap-2">
          <span aria-hidden="true" className="mr-1 text-[15px]">Set off from</span>
          {way.starts.map((place, i) => <button key={place} type="button" aria-pressed={i === start} onClick={() => change({ start: i })} className={`st-hand st-button ${i === start ? "st-on" : ""}`}>{nameAt(way, place)}</button>)}
        </div>
        <button type="button" aria-pressed={back} onClick={() => change({ back: !back, start: 0 })} className={`st-hand st-button ${back ? "st-on" : ""}`}>The other way round</button>
      </div>
    </>
  );
  const rulesTray = () => (
    <div className="flex flex-wrap gap-x-8 gap-y-3">
      <RuleChoices rules={rules} onChange={(part) => change({ rules: { ...rules, ...part } })} />
      <ShownChoice shown={drives.shown} onChange={onChange} />
    </div>
  );
  const nightsTray = () => (
      <>
        <TrayTop says={gone ? `You let ${inside(gone.name)} go.` : nights.length ? "" : "Keep a night and it comes back just as it was: car, road, sky and all."}>
          {gone ? <button type="button" onClick={() => { onNights((now) => [gone, ...now]); setGone(null); }} className="st-hand st-button">Undo</button> : null}
          <button type="button" onClick={() => { change(elsewhere(drives)); setWays("six"); }} className="st-hand st-button">Somewhere else</button>
          <Keeping
            key={night?.id ?? "none"}
            night={night}
            full={nights.length >= MOST_NIGHTS}
            onKeep={() => { setGone(null); onNights((now) => keepNight(now, drives)); }}
            onRename={(name) => onNights((now) => changeNight(now, night.id, { name }))}
            onLetGo={() => { setGone(night); onNights((now) => now.filter(({ id }) => id !== night.id)); }}
          />
        </TrayTop>
        {nights.length ? (
          <div role="group" aria-label="Nights you kept" className="st-night-row">
            {nights.slice(0, all ? undefined : FIRST).map((each) => {
              const there = findRoad(wayId(each));
              const taken = carIn(each);
              return <ViewButton key={each.id} view={{ road: there.id, at: each.start ? there.starts[each.start] : null, time: each.time, weather: each.weather, car: taken }} name={each.name} lines={[carOf(taken).name]} pressed={each.id === night?.id} onClick={() => goTo(each)} />;
            })}
          </div>
        ) : null}
        {!all && nights.length > FIRST ? <button type="button" onClick={() => setAll(true)} className="st-hand st-button">Show all {nights.length}</button> : null}
      </>
  );
  return (
    <Ready
      title="Just Drive"
      picture={{ car: chosen, road: open === "car" ? null : way.id, at: start ? way.starts[start] : null, time, weather }}
      cells={cells}
      open={open}
      onOpen={setOpen}
      news={news}
      last={left ? (
        <div className="st-night-left">
          <p className="min-w-0 flex-1 text-[15px]">{leftWords(left, true)}</p>
          <button type="button" aria-label={`Carry on. ${leftWords(left)}`} onClick={onCarryOn} className="st-hand st-button">Carry on</button>
        </div>
      ) : null}
      onBack={onBack}
      onDrive={onDrive}
    >
      {open === "car" ? carTray() : open === "road" ? roadTray() : open === "sky" ? <SkyChoices time={time} weather={weather} onChange={change} /> : open === "rules" ? rulesTray() : open === "nights" ? nightsTray() : null}
    </Ready>
  );
}
