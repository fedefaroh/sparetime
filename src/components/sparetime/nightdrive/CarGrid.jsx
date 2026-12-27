import { useEffect, useRef } from "react";
import { CAR_LIST } from "@/lib/night-drive";
import { Light } from "@/lib/night-drive-light";
import { drawSide } from "@/lib/night-drive-parked";

const [WIDTH, HEIGHT] = [100, 44];
const MARKS = 5;
// What to compare, from the least of it any car here has to the most.
const MEASURES = [["Speed", (car) => (car.power / car.drag) ** (1 / 3)], ["Pull", (car) => car.pull], ["Grip", (car) => car.grip], ["Brakes", (car) => car.brakes], ["Off the dry", (car) => car.wet + car.rough]]
  .map(([name, of]) => ({ name, of, least: Math.min(...CAR_LIST.map(of)), most: Math.max(...CAR_LIST.map(of)) }));

/** A car side on. */
export function CarSide({ car }) {
  const ref = useRef(null);
  useEffect(() => {
    const picture = new Light(WIDTH, HEIGHT);
    drawSide(picture, car);
    picture.show(ref.current.getContext("2d"));
  }, [car]);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} aria-hidden="true" className="block w-full rounded-[var(--st-radius)]" style={{ imageRendering: "pixelated" }} />;
}

/** A row of cars, one chosen: the six, unless it's given others. A car's `note` goes under its name. */
export function CarGrid({ label, cars = CAR_LIST, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="st-night-row st-night-row-cars">
      {cars.map((car) => (
        <button
          key={car.id}
          type="button"
          aria-pressed={car.id === value}
          aria-label={`${car.name}. ${car.kind}${car.note ? `. ${car.note}` : ""}`}
          onClick={() => onChange(car.id)}
          className={`st-hand min-w-0 rounded-[var(--st-radius-lg)] border p-1.5 ${car.id === value ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}
        >
          <CarSide car={car} />
          <span className="mt-1.5 block truncate text-sm font-semibold">{car.name.replace("The ", "")}</span>
          {car.note ? <span className="block truncate text-sm text-[var(--st-ink-soft)]">{car.note}</span> : null}
        </button>
      ))}
    </div>
  );
}

const marksOf = (car, { of, least, most }) => Math.max(1, Math.min(MARKS, 1 + Math.round(((of(car) - least) / (most - least)) * (MARKS - 1))));
const Marks = ({ count, size }) => Array.from({ length: MARKS }, (_, i) => <span key={i} aria-hidden="true" className={`${size} border border-[var(--st-ink)] ${i < count ? "bg-[var(--st-ink)]" : ""}`} />);

/** How it compares with the others, on one line. */
export function CarBars({ car }) {
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--st-ink-soft)]">
      {MEASURES.map((measure) => {
        const count = marksOf(car, measure);
        return <div key={measure.name} className="flex items-center gap-1.5"><dt>{measure.name}</dt><dd aria-label={`${count} of ${MARKS}`} className="flex gap-0.5"><Marks count={count} size="h-2.5 w-3" /></dd></div>;
      })}
    </dl>
  );
}

/** What it's like, in words and next to the others. */
export function CarAbout({ car, children }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div aria-live="polite">
        <h2 className="font-display text-[1.25rem] leading-tight">{car.name}</h2>
        <p className="mt-1 text-[15px] text-[var(--st-ink-soft)]">{car.kind}</p>
        {car.about ? <p className="mt-2 text-[15px]">{car.about}</p> : null}
        {children}
      </div>
      <dl className="grid grid-cols-[auto_1fr] content-start items-center gap-x-4 gap-y-1.5 text-[15px]">
        {MEASURES.map((measure) => {
          const { name } = measure;
          const marks = marksOf(car, measure);
          return (
            <div key={name} className="contents">
              <dt className="text-[var(--st-ink-soft)]">{name}</dt>
              <dd aria-label={`${marks} of ${MARKS}`} className="flex gap-1">
                <Marks count={marks} size="h-2.5 w-5" />
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
