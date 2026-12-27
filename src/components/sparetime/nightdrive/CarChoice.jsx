import { useEffect, useRef, useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import ParkedCar from "@/components/sparetime/nightdrive/ParkedCar";
import { CARS, CAR_LIST } from "@/lib/night-drive";
import { Light } from "@/lib/night-drive-light";
import { drawSide } from "@/lib/night-drive-parked";
import { findRoad, nameAt } from "@/lib/night-drive-roads";
import { timeText } from "@/lib/night-drive-saved";

const [WIDTH, HEIGHT] = [100, 44];
const MARKS = 5;
// What to compare, and the least and most of it any car here has.
const MEASURES = [["Speed", (car) => (car.power / car.drag) ** (1 / 3)], ["Pull", (car) => car.pull], ["Grip", (car) => car.grip], ["Brakes", (car) => car.brakes], ["In the wet", (car) => car.wet + car.rough]]
  .map(([name, of]) => ({ name, of, least: Math.min(...CAR_LIST.map(of)), most: Math.max(...CAR_LIST.map(of)) }));

function Side({ car }) {
  const ref = useRef(null);
  useEffect(() => {
    const picture = new Light(WIDTH, HEIGHT);
    drawSide(picture, car);
    picture.show(ref.current.getContext("2d"));
  }, [car]);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} aria-hidden="true" className="block w-full rounded-[var(--st-radius)]" style={{ imageRendering: "pixelated" }} />;
}

function Measures({ car }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5 text-[15px]">
      {MEASURES.map(({ name, of, least, most }) => {
        const marks = 1 + Math.round(((of(car) - least) / (most - least)) * (MARKS - 1));
        return (
          <div key={name} className="contents">
            <dt className="text-[var(--st-ink-soft)]">{name}</dt>
            <dd aria-label={`${marks} of ${MARKS}`} className="flex gap-1">
              {Array.from({ length: MARKS }, (_, i) => <span key={i} aria-hidden="true" className={`h-2.5 w-5 border border-[var(--st-ink)] ${i < marks ? "bg-[var(--st-ink)]" : ""}`} />)}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Which car, and how to take it out. `mode` is "clock" or "free". */
export default function CarChoice({ mode, drives, hasGhost, onBack, onDrive }) {
  const road = findRoad("hill");
  const [id, setId] = useState(drives.car);
  const [alone, setAlone] = useState(drives.alone);
  const [from, setFrom] = useState(road.starts[0]);
  const car = CARS[id];
  const best = drives.best[road.id][id];
  return (
    <section aria-label="Choose a car" className="mx-auto w-full max-w-[46rem] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <p className="text-[15px] font-semibold">{mode === "clock" ? "Against the clock" : "Just Drive"}</p>
      </div>
      <ParkedCar car={car} />
      <div role="group" aria-label="Car" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {CAR_LIST.map((each) => (
          <button
            key={each.id}
            type="button"
            aria-pressed={each.id === id}
            aria-label={`${each.name}. ${each.kind}`}
            onClick={() => setId(each.id)}
            className={`st-hand min-w-0 rounded-[var(--st-radius-lg)] border p-1.5 ${each.id === id ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}
          >
            <Side car={each} />
            <span className="mt-1.5 block truncate text-sm font-semibold">{each.name.replace("The ", "")}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <div aria-live="polite" className="min-w-0">
          <h2 className="font-display text-[1.25rem] leading-tight">{car.name}</h2>
          <p className="mt-1 text-[15px] text-[var(--st-ink-soft)]">{car.kind}</p>
        </div>
        <button type="button" onClick={() => onDrive({ car: id, alone, at: from })} className="st-hand st-button st-button-primary min-w-[8rem]">Drive</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[15px]">{car.about}</p>
          {mode === "clock" ? <p className="mt-2 text-[15px] tabular-nums">{best ? `Your best in it is ${timeText(best.time)}.` : "You haven’t timed this one yet."}</p> : null}
        </div>
        <Measures car={car} />
      </div>
      {mode === "free" ? (
        <Choice label="Set off from" options={road.starts.map((at) => [at, nameAt(road, at)])} value={from} onChange={setFrom} />
      ) : hasGhost(id) ? (
        <Choice label="On the road" options={[[false, "You and your best"], [true, "Just you"]]} value={alone} onChange={setAlone} />
      ) : null}
    </section>
  );
}
