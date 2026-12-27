import { useState } from "react";
import { CarAbout, CarGrid } from "@/components/sparetime/nightdrive/CarGrid";
import Picture from "@/components/sparetime/nightdrive/Picture";
import RoadGrid, { OwnRoads } from "@/components/sparetime/nightdrive/RoadGrid";
import { RuleChoices, ShownChoice, SkyGrid } from "@/components/sparetime/nightdrive/SkyChoices";
import Tabs from "@/components/sparetime/nightdrive/Tabs";
import ViewButton from "@/components/sparetime/nightdrive/View";
import { CARS, carOf } from "@/lib/night-drive";
import { LONGEST_NIGHT_NAME, MOST_NIGHTS, changeNight, elsewhere, keepNight, sameNight, tidyNightName } from "@/lib/night-drive-nights";
import { findRoad, nameAt, outlineOf } from "@/lib/night-drive-roads";
import { sameOwn, wayId } from "@/lib/night-drive-table";
import { TRAFFIC, skyName } from "@/lib/night-drive-sky";

const [SIZE, SPACE] = [56, 6];
const FIRST = 3; // kept nights shown before you ask for the rest
const inside = (name) => name.replace(/^The/, "the");

/** The road from above, with an arrow at the start for the way it's driven. */
function Shape({ way }) {
  const points = outlineOf(way, SIZE - SPACE * 2).map(([x, y]) => [x + SPACE, y + SPACE]);
  const [[x, y], [nx, ny]] = [points[1], points[3]];
  const angle = Math.atan2(ny - y, nx - x);
  const corner = (long, turn) => `${(x + Math.cos(angle + turn) * long).toFixed(1)},${(y + Math.sin(angle + turn) * long).toFixed(1)}`;
  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" className="shrink-0">
      <polygon points={points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <polygon points={`${corner(8, 0)} ${corner(6.5, 2.3)} ${corner(6.5, -2.3)}`} fill="currentColor" />
    </svg>
  );
}

/** Whether tonight is one you kept: keep it, or call it something and let it go. */
function Keeping({ night, full, onKeep, onRename, onLetGo }) {
  const [name, setName] = useState(night?.name ?? "");
  if (!night) return full ? <p className="text-sm text-[var(--st-ink-soft)]">You’ve kept {MOST_NIGHTS}. Let one go to keep another.</p> : <button type="button" onClick={onKeep} className="st-hand st-button">Keep this night</button>;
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
        className="min-h-[2.75rem] min-w-0 flex-1 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-base sm:w-64 sm:flex-none"
      />
      <button type="button" onClick={onLetGo} className="st-hand st-button">Let it go</button>
    </>
  );
}

/**
 * Before setting off in Just Drive. It opens as you last had it, so Drive is all there is to press; everything else
 * can be changed, and the picture shows it. `mine` is the car from the Garage that's chosen, or null, and `left` the
 * drive you left part of the way round, or null. `roads` are the ones you've saved in the Road Maker. `working` says
 * whether anything isn't saved yet, { cars, roads }.
 */
export default function JustDrive({ drives, nights, left, garage, roads, working, mine, onChange, onNights, onCarryOn, onGarage, onRoads, onBack, onDrive }) {
  const { road, own, back, start, time, weather, car: carId, rules } = drives;
  const [tab, setTab] = useState("road");
  const [all, setAll] = useState(false);
  const [gone, setGone] = useState(null); // the nights as they were before one was let go
  const way = findRoad(wayId(drives));
  const still = !own || roads.some((one) => sameOwn(one, own));
  const chosen = mine ?? carId;
  const car = carOf(chosen);
  const at = start ? way.starts[start] : null;
  const night = sameNight(nights, drives);
  const change = (part) => {
    setGone(null);
    onChange(part);
  };
  const carIn = ({ built, car: usual }) => garage.find(({ id }) => id === built) ?? usual;
  const tabs = [["road", "Road", way.name], ["sky", "Sky", skyName(time, weather)], ["car", "Car", car.name], ["rules", "The night", TRAFFIC.find(([id]) => id === rules.traffic)[1]]];
  return (
    <section aria-label="Just Drive" className="mx-auto min-h-[calc(100dvh-11rem)] w-full max-w-[46rem] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="min-w-0 text-center text-[15px] font-semibold">Just Drive</h2>
        <button type="button" onClick={onDrive} className="st-hand st-button st-button-primary min-w-[6rem]">Drive</button>
      </div>
      <Picture car={chosen} road={tab === "car" ? null : way.id} at={at} time={time} weather={weather} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p aria-live="polite" className="text-[15px]"><span className="font-semibold">{way.name}{back ? ", the other way round" : ""}.</span> From {inside(nameAt(way, way.starts[start]))}. {skyName(time, weather)}.</p>
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <button type="button" onClick={() => change(elsewhere(drives))} className="st-hand st-button">Somewhere else</button>
          <Keeping
            key={night?.id ?? "none"}
            night={night}
            full={nights.length >= MOST_NIGHTS}
            onKeep={() => { setGone(null); onNights((now) => keepNight(now, drives)); }}
            onRename={(name) => onNights((now) => changeNight(now, night.id, { name }))}
            onLetGo={() => { setGone(night); onNights((now) => now.filter(({ id }) => id !== night.id)); }}
          />
        </div>
      </div>
      {gone ? (
        <div role="status" className="flex items-center justify-between gap-3 border-t border-[var(--st-line)] pt-3">
          <p className="text-[15px]">You let {inside(gone.name)} go.</p>
          <button type="button" onClick={() => { onNights((now) => [gone, ...now]); setGone(null); }} className="st-hand st-button">Undo</button>
        </div>
      ) : null}
      {left ? (
        <div className="flex items-center justify-between gap-3 border-t border-[var(--st-line)] pt-3">
          <p className="text-[15px]">You left {inside(left.built?.name ?? CARS[left.car].name)} on {inside(findRoad(wayId(left)).name)}, at {inside(nameAt(findRoad(wayId(left)), left.at))}.</p>
          <button type="button" onClick={onCarryOn} className="st-hand st-button">Carry on</button>
        </div>
      ) : null}
      {nights.length ? (
        <div role="group" aria-label="Nights you kept" className="space-y-2 border-t border-[var(--st-line)] pt-3">
          <h3 className="text-[15px] font-semibold">Nights you kept</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {nights.slice(0, all ? undefined : FIRST).map((each) => {
              const there = findRoad(wayId(each));
              const taken = carIn(each);
              return (
                <ViewButton
                  key={each.id}
                  view={{ road: there.id, at: each.start ? there.starts[each.start] : null, time: each.time, weather: each.weather, car: taken }}
                  name={each.name}
                  lines={[carOf(taken).name]}
                  pressed={each.id === night?.id}
                  onClick={() => change({ road: each.road, own: each.own, back: each.back, start: each.start, time: each.time, weather: each.weather, car: each.car, built: typeof taken === "string" ? null : taken.id, rules: each.rules })}
                />
              );
            })}
          </div>
          {!all && nights.length > FIRST ? <button type="button" onClick={() => setAll(true)} className="st-hand st-button">Show all {nights.length}</button> : null}
        </div>
      ) : null}
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div role="tabpanel" id="night-panel" aria-labelledby={`night-tab-${tab}`} className="space-y-4">
        {tab === "road" ? (
          <>
            <p className="text-[15px]">{way.about}</p>
            <RoadGrid drives={drives} car={chosen} value={own ? null : road} onChange={(id) => change({ road: id, own: null, start: 0 })} />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h3 className="text-[15px] font-semibold">From your Road Maker</h3>
              <button type="button" onClick={onRoads} className="st-hand st-button">{roads.length || working.roads ? "Open the Road Maker" : "Make a road"}</button>
            </div>
            {still ? null : <p className="text-[15px]">This is {inside(own.name)} as it was the night you kept it.</p>}
            {roads.length ? <OwnRoads roads={roads} value={own} time={time} weather={weather} car={chosen} onChange={(one) => change({ own: one, start: 0 })} /> : <p className="text-[15px] text-[var(--st-ink-soft)]">Make a road of your own from pieces. It’s only for Just Drive.</p>}
            <div role="group" aria-label="Which way round" className="space-y-2">
              <h3 className="text-[15px] font-semibold">Which way round</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {[false, true].map((other) => {
                  const one = findRoad(wayId({ road, own, back: other }));
                  return (
                    <button key={String(other)} type="button" aria-pressed={back === other} onClick={() => change({ back: other, start: 0 })} className={`st-hand flex min-w-0 items-center gap-3 rounded-[var(--st-radius-lg)] border p-2.5 text-left ${back === other ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}>
                      <Shape way={one} />
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold">{other ? "The other way" : "The usual way"}</span>
                        <span className="block text-sm font-normal text-[var(--st-ink-soft)]">{one.names.slice(1, 3).map(([, called], i) => (i ? inside(called) : called)).join(", then ") || "Round, and home again"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div role="group" aria-label="Where from" className="space-y-2">
              <h3 className="text-[15px] font-semibold">Where from</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {way.starts.map((place, i) => <ViewButton key={place} view={{ road: way.id, at: place, time, weather, car: chosen }} name={nameAt(way, place)} lines={own && i ? [`${(place / 1609.3).toFixed(1)} miles round`] : []} pressed={i === start} onClick={() => change({ start: i })} />)}
              </div>
            </div>
          </>
        ) : null}
        {tab === "sky" ? <SkyGrid road={way.id} car={chosen} time={time} weather={weather} onChange={change} /> : null}
        {tab === "car" ? (
          <>
            <CarGrid label="The six" value={mine ? null : carId} onChange={(id) => change({ car: id, built: null })} />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h3 className="text-[15px] font-semibold">From your Garage</h3>
              <button type="button" onClick={onGarage} className="st-hand st-button">{garage.length || working.cars ? "Open the Garage" : "Build a car"}</button>
            </div>
            {garage.length ? <CarGrid label="From your Garage" cars={garage} value={mine?.id} onChange={(id) => change({ built: id })} /> : <p className="text-[15px] text-[var(--st-ink-soft)]">Make a car of your own from parts. It’s only for Just Drive.</p>}
            <CarAbout car={car} />
          </>
        ) : null}
        {tab === "rules" ? (
          <>
            <RuleChoices rules={rules} onChange={(part) => change({ rules: { ...rules, ...part } })} />
            <ShownChoice shown={drives.shown} onChange={onChange} />
          </>
        ) : null}
      </div>
    </section>
  );
}
