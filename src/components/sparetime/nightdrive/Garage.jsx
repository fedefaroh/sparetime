import { useMemo, useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { CarAbout, CarGrid, CarSide } from "@/components/sparetime/nightdrive/CarGrid";
import Workshop from "@/components/sparetime/nightdrive/Workshop";
import { BENCH, LONGEST_CAR_NAME, MOST_CARS, addCar, anyPlan, buildCar, carWords, changeCar, earlierOf, nameFor, partName, partOf, tidyCarName, tryOut } from "@/lib/night-drive-garage";

const MOST_UNDO = 40;
// Which way the car turns to show what's being worked on.
const [FACE, SIDE, TAIL] = [2.35, Math.PI / 2, 0.75];
const SHOWS = { body: FACE, engine: 2.6, wheels: SIDE, paint: 1.9, pipes: TAIL, top: 2, bumper: 2.6, lights: 2.6, tyres: SIDE, height: SIDE };

/** A way of putting back the last thing that changed: { cars, chosen }. */
const useUndo = () => {
  const [past, setPast] = useState([]);
  return { last: past.at(-1) ?? null, remember: (then) => setPast((before) => [...before, then].slice(-MOST_UNDO)), forget: () => setPast((before) => before.slice(0, -1)) };
};

/** "on Saturday, December 27, at 8:30 AM" */
const whenText = (at) => `on ${new Date(at).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(" at ", ", at ")}`;

/** How a car was each time it went out, to go back to. */
function Earlier({ name, versions, onChoose }) {
  return (
    <div className="space-y-2 border-t border-[var(--st-line)] pt-4">
      <h3 className="text-[15px] font-semibold">Earlier versions</h3>
      <p className="text-[15px] text-[var(--st-ink-soft)]">{name} is kept as it was each time you change it and take it out.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {versions.map((version) => (
          <li key={version.at}>
            <button type="button" onClick={() => onChoose(version)} className="st-hand flex w-full items-center gap-3 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] p-1.5 pr-3 text-left hover:bg-[var(--st-hover)]">
              <span className="w-24 shrink-0"><EarlierSide plan={version.plan} /></span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">Go back to this</span>
                <span className="block text-[var(--st-ink-soft)]">As it was {whenText(version.at)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
function EarlierSide({ plan }) {
  const car = useMemo(() => buildCar({ id: 0, name: "", plan }), [plan]);
  return <CarSide car={car} />;
}

/** One part's row, and the number to paint when there is one. */
function Part({ part, plan, onFit }) {
  const { label, options } = partOf(part);
  if (part === "driven") return <Choice label={label} options={options} value={plan.driven} onChange={(driven) => onFit({ driven }, "wheels")} />;
  return (
    <>
      <Choice label={label} options={options} value={plan[part]} onChange={(id) => onFit({ [part]: id }, part)} />
      {part === "mark" && plan.mark === "number" ? (
        <div role="group" aria-label="Number" className="flex items-center gap-2">
          <button type="button" aria-label="One less" disabled={plan.number <= 1} onClick={() => onFit({ number: plan.number - 1 }, "paint")} className="st-hand st-button min-w-[2.75rem]">−</button>
          <input
            type="text"
            inputMode="numeric"
            aria-label="Number, from 1 to 99"
            value={plan.number}
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              const number = Number(event.target.value.replace(/\D/g, "").slice(-2));
              if (number) onFit({ number }, "paint");
            }}
            className="min-h-[2.75rem] w-14 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] text-center text-base tabular-nums"
          />
          <button type="button" aria-label="One more" disabled={plan.number >= 99} onClick={() => onFit({ number: plan.number + 1 }, "paint")} className="st-hand st-button min-w-[2.75rem]">+</button>
        </div>
      ) : null}
    </>
  );
}

/**
 * The Garage in Just Drive: your cars, and a bench of parts for the one you're on. `cars` is what's saved,
 * and everything is saved as it's fitted.
 */
export default function Garage({ cars, chosen, time, weather, onChange, onChoose, onBack, onDrive }) {
  const [tab, setTab] = useState("body");
  const [view, setView] = useState({ turn: FACE });
  const [news, setNews] = useState("");
  const { last, remember, forget } = useUndo();
  const saved = cars.find(({ id }) => id === chosen) ?? cars[0] ?? null;
  const [name, setName] = useState({ id: null, text: "" }); // while it's being typed
  const car = useMemo(() => (saved ? buildCar(saved) : null), [saved]);
  const tried = useMemo(() => (car ? tryOut(car) : null), [car]);
  const all = useMemo(() => cars.map(buildCar), [cars]);

  const put = (next, id, words = "") => {
    remember({ cars, chosen: saved?.id ?? null });
    onChange(next);
    if (id !== chosen) onChoose(id);
    setNews(words);
  };
  const make = (plan) => {
    const next = addCar(cars, plan);
    if (next === cars) return;
    put(next, next.at(-1).id, `${next.at(-1).name} is in the Garage.`);
    setView({ turn: FACE });
  };
  const fit = (part, shown) => {
    put(changeCar(cars, saved.id, { plan: { ...saved.plan, ...part } }), saved.id);
    setView({ turn: SHOWS[shown] ?? FACE });
  };
  const goBack = ({ at, plan }) => {
    put(changeCar(cars, saved.id, { plan }), saved.id, `${saved.name} is how it was ${whenText(at)}. Undo puts it back.`);
    setView({ turn: FACE });
  };
  const undo = () => {
    onChange(last.cars);
    onChoose(last.chosen);
    forget();
    setNews("Put back.");
  };
  const open = (id) => {
    setTab(id);
    setView({ turn: SHOWS[id] });
  };

  if (!saved) {
    return (
      <section aria-label="The Garage" className="mx-auto w-full max-w-[46rem] space-y-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
          <h2 className="text-[15px] font-semibold">The Garage</h2>
        </div>
        <p className="font-display text-[1.25rem] leading-tight">Nothing in here yet.</p>
        <p className="text-[15px] text-[var(--st-ink-soft)]">Build a car from parts and take it out in Just Drive. All the parts are here from the start.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => make()} className="st-hand st-button st-button-primary">Build a car</button>
          <button type="button" onClick={() => make(anyPlan())} className="st-hand st-button">Surprise me</button>
          {last ? <button type="button" onClick={undo} className="st-hand st-button">Put it back</button> : null}
        </div>
        <p role="status" className="text-[15px]">{news}</p>
      </section>
    );
  }

  const earlier = earlierOf(saved);
  const words = carWords(car, saved.plan, tried);
  const parts = BENCH.find(([id]) => id === tab)[2];
  const full = cars.length >= MOST_CARS;
  const typed = name.id === saved.id ? name.text : saved.name;
  const keepName = () => {
    if (name.id !== saved.id) return;
    const next = tidyCarName(name.text) || nameFor(cars.filter(({ id }) => id !== saved.id));
    if (next !== saved.name) put(changeCar(cars, saved.id, { name: next }), saved.id);
    setName({ id: null, text: "" });
  };
  return (
    <section aria-label="The Garage" className="mx-auto min-h-[calc(100dvh-11rem)] w-full max-w-[46rem] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="min-w-0 text-center text-[15px] font-semibold">The Garage</h2>
        <button type="button" onClick={() => onDrive(car)} className="st-hand st-button st-button-primary">Take it out</button>
      </div>
      <Workshop car={car} words={words} view={view} time={time} weather={weather} onPart={open} />
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={typed}
          maxLength={LONGEST_CAR_NAME}
          autoComplete="off"
          aria-label="The car’s name"
          onChange={(event) => setName({ id: saved.id, text: event.target.value })}
          onBlur={keepName}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="min-h-[2.75rem] min-w-0 flex-1 basis-full sm:basis-[10rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 font-display text-[1.125rem]"
        />
        <button type="button" onClick={() => fitAll(anyPlan())} className="st-hand st-button">Surprise me</button>
        <button type="button" disabled={!last} onClick={undo} className="st-hand st-button">Undo</button>
      </div>
      <div role="tablist" aria-label="Parts" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {BENCH.map(([id, label, [first]]) => (
          <button key={id} type="button" role="tab" id={`garage-tab-${id}`} aria-selected={tab === id} aria-controls="garage-bench" onClick={() => open(id)} className={`st-hand min-h-[3.25rem] min-w-0 rounded-[var(--st-radius)] border px-3 py-1.5 text-left ${tab === id ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}>
            <span className="block text-sm font-normal text-[var(--st-ink-soft)]">{label}</span>
            <span className="block truncate text-[15px] font-semibold">{partName(first, saved.plan[first])}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="garage-bench" aria-labelledby={`garage-tab-${tab}`} className="space-y-4">
        {parts.map((part) => <Part key={part} part={part} plan={saved.plan} onFit={fit} />)}
      </div>
      <div className="border-t border-[var(--st-line)] pt-4">
        <CarAbout car={{ ...car, about: words }}>
          <p className="mt-2 text-[15px] tabular-nums">
            {tried.sixty === null ? "It never sees 60." : `60 in ${tried.sixty.toFixed(1)} seconds.`} {tried.top} miles an hour at most. Stops in {tried.stops} metres. {Math.round(car.weight / 10) * 10} kilos.
          </p>
        </CarAbout>
      </div>
      {earlier.length ? <Earlier name={saved.name} versions={earlier} onChoose={goBack} /> : null}
      <div className="space-y-3 border-t border-[var(--st-line)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold">Your cars</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={full} onClick={() => make()} className="st-hand st-button">New car</button>
            <button type="button" disabled={full} onClick={() => make(saved.plan)} className="st-hand st-button">Copy this one</button>
            <button type="button" onClick={takeApart} className="st-hand st-button">Take it apart</button>
          </div>
        </div>
        <CarGrid label="Your cars" cars={all} value={saved.id} onChange={(id) => { onChoose(id); setNews(""); }} />
        <p role="status" className="min-h-[1.5rem] text-[15px] text-[var(--st-ink-soft)]">{news || (full ? "The Garage is full. Take one apart to make room." : "Everything is kept as you fit it.")}</p>
      </div>
    </section>
  );

  function fitAll(plan) {
    put(changeCar(cars, saved.id, { plan }), saved.id);
    setView({ turn: FACE });
  }
  function takeApart() {
    const at = cars.findIndex(({ id }) => id === saved.id);
    const left = cars.filter(({ id }) => id !== saved.id);
    put(left, (left[at] ?? left.at(-1))?.id ?? null, `${saved.name} is in pieces. Undo puts it back.`);
  }
}
