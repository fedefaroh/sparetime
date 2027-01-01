import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import Switch from "@/components/sparetime/settings/Choice";
import { CarGrid } from "@/components/sparetime/nightdrive/CarGrid";
import Ready, { Halves, TrayTop } from "@/components/sparetime/nightdrive/Ready";
import RoadGrid, { OwnRoads } from "@/components/sparetime/nightdrive/RoadGrid";
import { PassingChoice, RuleChoices, ShownChoice, SkyChoices } from "@/components/sparetime/nightdrive/SkyChoices";
import ViewButton from "@/components/sparetime/nightdrive/View";
import { carOf } from "@/lib/night-drive";
import { LONGEST_NIGHT_NAME, MOST_NIGHTS, changeNight, elsewhere, keepNight, leftWords, sameNight, tidyNightName } from "@/lib/night-drive-nights";
import { findRoad, milesRound, nameAt } from "@/lib/night-drive-roads";
import { TRAFFIC, WEATHERS, skyName } from "@/lib/night-drive-sky";
import { parseDrives } from "@/lib/night-drive-saved";
import { sameOwn, wayId } from "@/lib/night-drive-table";

const FIRST = 6; // kept nights shown before you ask for the rest
const inside = (name) => name.replace(/^The/, "the");
/** Where you can set off from. Two places with one name are told apart by which you come to first. */
const startsOn = (way) => way.starts.map((place, i, all) => {
  const name = nameAt(way, place);
  const before = all.slice(0, i).filter((each) => nameAt(way, each) === name).length;
  return [i, before ? `${name}, ${["later on", "later still"][before - 1] ?? before + 1}` : name];
});
const plainly = ({ grip, gravity }) => grip === parseDrives(null).rules.grip && gravity === parseDrives(null).rules.gravity;
const yours = (list) => (list.length ? `Yours, ${list.length}` : "Yours");

/** Whether tonight is one you kept: keep it, or call it something and let it go. */
function Keeping({ night, full, onKeep, onRename, onLetGo }) {
  const [name, setName] = useState(night?.name ?? "");
  if (!night) return full ? <p>You’ve kept {MOST_NIGHTS}. Let one go to keep another.</p> : <button type="button" onClick={onKeep} className="st-hand st-button">Keep this one</button>;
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
        className="st-inlay"
      />
      <button type="button" onClick={onLetGo} className="st-hand st-button">Let it go</button>
    </>
  );
}

/**
 * Getting ready in Just Drive. It opens as you last had it, so Drive is all there is to press; everything else can be
 * changed, and the picture shows it. `tray` is the one to open with, or null. `mine` is the car from the Garage that's
 * chosen, or null, and `left` the drive you left part of the way round, or null. `roads` are the ones you've saved in
 * the Road Maker, and `onTheBench` the name of the car on the bench in the Garage, if there's one. `working` says whether anything isn't saved yet, { cars, roads }.
 */
export default function JustDrive({ drives, onTheBench, nights, left, garage, roads, working, mine, tray = null, news, onChange, onNights, onCarryOn, onGarage, onRoads, onBack, onDrive }) {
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
    ["garage", "Garage", onTheBench ?? "Empty", garage.length ? `${garage.length} of yours to drive` : onTheBench ? "On the bench, not saved yet" : "Build a car of your own", null, onGarage],
    ["road", "Road", way.name, still ? (way.endless ? "It never bends, and it never ends" : `${milesRound(way)} miles round`) : "As it was the night you kept it"],
    ["sky", "Sky", skyName(time, weather), WEATHERS.find(({ id }) => id === weather).about],
    ["traffic", "Traffic", TRAFFIC.find(([id]) => id === rules.traffic)[1], plainly(rules) ? "Grip and gravity as they are" : "Grip or gravity changed"],
    ["nights", "Nights", night ? night.name : nights.length ? `${nights.length} kept` : "None yet", night ? "Tonight is one you kept" : "Each comes back just as it was"],
  ];

  const carTray = () => (
    <>
      <Halves halves={[["six", "The six"], ["yours", yours(garage)]]} value={cars} onChange={setCars} />
      {cars === "six" ? <CarGrid label="The six" value={mine ? null : carId} onChange={(id) => change({ car: id, built: null })} /> : garage.length ? <CarGrid label="From your Garage" cars={garage} value={mine?.id} onChange={(id) => change({ built: id })} /> : null}
      <TrayTop says={cars === "yours" && !garage.length ? (working.cars ? "There’s one in the Garage you haven’t saved yet." : "Nothing here yet. Build a car from parts and it’ll be here to drive.") : <><b className="font-semibold">{car.name}.</b> {car.kind}.{cars === "yours" && working.cars ? " There’s one in the Garage you haven’t saved yet." : ""}</>}>
        {cars === "yours" && !garage.length && !working.cars ? <button type="button" onClick={onGarage} className="st-hand st-button">Build a car</button> : null}
      </TrayTop>
    </>
  );
  const roadTray = () => (
    <>
      <Halves halves={[["six", "The seven"], ["yours", yours(roads)]]} value={ways} onChange={setWays} />
      {ways === "six" ? <RoadGrid drives={drives} car={chosen} value={own ? null : road} onChange={(id) => change({ road: id, own: null, start: 0 })} /> : roads.length ? <OwnRoads roads={roads} value={own} time={time} weather={weather} car={chosen} onChange={(one) => change({ own: one, start: 0 })} /> : null}
      <TrayTop says={ways === "yours" && !roads.length && !own ? (working.roads ? "There’s one in the Road Maker you haven’t saved yet." : "Nothing here yet. Make a road from pieces and it’ll be here to drive.") : <><b className="font-semibold">{way.name}.</b> {still ? `${way.kind ? `${way.kind}. ` : ""}${way.endless ? "It never ends." : `${milesRound(way)} miles round.`}` : "As it was the night you kept it."}{ways === "yours" && working.roads ? " There’s one in the Road Maker you haven’t saved yet." : ""}</>}>
        {ways === "yours" && !roads.length && !working.roads ? <button type="button" onClick={onRoads} className="st-hand st-button">Make a road</button> : null}
      </TrayTop>
      <Choice label="Set off from" options={startsOn(way)} value={start} onChange={(i) => change({ start: i })} />
      <Switch label={way.endless ? "The other way" : "The other way round"} checked={back} onChange={() => change({ back: !back, start: 0 })} />
    </>
  );
  const rulesTray = () => (
    <div className="st-night-group">
      <RuleChoices rules={rules} passing={false} onChange={(part) => change({ rules: { ...rules, ...part } })} />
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
      set={{ car: chosen, road: way.id, time, weather, traffic: rules.traffic }}
      picture={{ car: chosen, road: way.id, faced: open === "car", at: start ? way.starts[start] : null, time, weather }}
      cells={cells}
      goes={open === "car" ? { label: "Garage", onClick: onGarage } : open === "road" ? { label: "Road Maker", onClick: onRoads } : null}
      open={open}
      onOpen={setOpen}
      news={news}
      last={left ? (
        <div className="st-night-left">
          <p>{leftWords(left, true)}</p>
          <button type="button" aria-label={`Carry on. ${leftWords(left)}`} onClick={onCarryOn} className="st-hand st-button">Carry on</button>
        </div>
      ) : null}
      onBack={onBack}
      onDrive={onDrive}
    >
      {open === "car" ? carTray() : open === "road" ? roadTray() : open === "sky" ? <SkyChoices time={time} weather={weather} onChange={change}><PassingChoice rules={rules} onChange={(part) => change({ rules: { ...rules, ...part } })} /></SkyChoices> : open === "traffic" ? rulesTray() : open === "nights" ? nightsTray() : null}
    </Ready>
  );
}
