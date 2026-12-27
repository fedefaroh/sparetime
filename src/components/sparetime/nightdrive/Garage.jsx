import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { CarAbout, CarGrid, CarSide } from "@/components/sparetime/nightdrive/CarGrid";
import Tabs from "@/components/sparetime/nightdrive/Tabs";
import Workshop from "@/components/sparetime/nightdrive/Workshop";
import { clearCar, differs, fit, isFull, onBench, redo, saveCar, startCar, undo } from "@/lib/night-drive-bench";
import { BENCH, LONGEST_CAR_NAME, LONGEST_PLATE, anyPlan, buildCar, carWords, earlierOf, nameFor, partLabel, partName, partOf, tidyCarName, tidyPlate, tryOut } from "@/lib/night-drive-garage";

// Which way the car turns to show what's being worked on.
const [FACE, SIDE, TAIL] = [2.35, Math.PI / 2, 0.75];
const SHOWS = { body: FACE, engine: 2.6, wheels: SIDE, lights: 2.6, paint: 1.9, extras: 2, pipes: TAIL, bumper: 2.6, tyres: SIDE, height: SIDE, fogs: 2.75, tails: 0.45, plate: 0.45, panel: 1.9, top: 2, behind: 0.9, aerial: 1.1 };
const TAB_OF = Object.fromEntries(BENCH.flatMap(([id, , parts]) => parts.map((part) => [part, id])));
Object.assign(TAB_OF, { number: "paint", plate: "lights" });
const SAID = { driven: "what pushes it", top: "what’s on top", behind: "what’s on the back", charm: "what’s on the mirror" };
/** What a step changed, in words: "the headlights", or "a few things". */
const stepText = (parts) => (parts.length > 2 ? "a few things" : parts.map((part) => SAID[part] ?? `the ${partLabel(part).toLowerCase()}`).join(" and "));

/** "on Saturday, December 27, at 8:30 AM" */
const whenText = (at) => `on ${new Date(at).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(" at ", ", at ")}`;

/** How a car was each time it went out, to go back to. */
function Earlier({ name, versions, onChoose }) {
  return (
    <div className="space-y-2 border-t border-[var(--st-line)] pt-4">
      <h3 className="text-[15px] font-semibold">Earlier versions</h3>
      <p className="text-[15px] text-[var(--st-ink-soft)]">{name} is kept as it was each time you save something new.</p>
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
      {part === "tails" ? (
        <label className="block space-y-2">
          <span className="block text-[15px] font-semibold">{partLabel("plate")}</span>
          <input
            type="text"
            value={plan.plate}
            maxLength={LONGEST_PLATE + 2}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="Blank"
            onChange={(event) => onFit({ plate: tidyPlate(event.target.value) }, "tails")}
            className="block min-h-[2.75rem] w-36 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-center font-display text-[1.125rem]"
          />
        </label>
      ) : null}
      {part === "charm" && plan.charm !== "nothing" ? <p className="text-[15px] text-[var(--st-ink-soft)]">You’ll see it from inside, when you’re driving.</p> : null}
    </>
  );
}

/**
 * The Garage in Just Drive: your cars, and a bench of parts for the one you're on. `cars` is what's saved and `bench`
 * what you're working on, which waits for you but isn't in the Garage until it's saved. `back` is how you left it when
 * you took a car out, { turn, scroll }, or null.
 */
export default function Garage({ cars, bench, back = null, time, weather, onBench: keep, onSave, onBack, onDrive }) {
  const rootRef = useRef(null);
  const facing = useRef(back?.turn ?? FACE);
  const [view, setView] = useState(() => ({ turn: back?.turn ?? SHOWS[bench.tab] }));
  const [news, setNews] = useState("");
  const [gone, setGone] = useState(null); // { name, cars, bench } from before a car was taken apart
  const [name, setName] = useState({ id: null, text: "" }); // while it's being typed
  const works = useMemo(() => onBench(bench, cars), [bench, cars]);
  const work = works.find(({ id }) => id === bench.on) ?? works[0] ?? null;
  const all = useMemo(() => works.map((one) => ({ ...buildCar(one), note: one.saved ? null : "Not saved" })), [works]);
  const car = all.find(({ id }) => id === work?.id) ?? null;
  const tried = useMemo(() => (car ? tryOut(car) : null), [car]);

  // Back from a drive, everything is where you left it.
  useLayoutEffect(() => {
    const window = rootRef.current?.closest(".st-window-body");
    if (window && back) window.scrollTop = back.scroll;
  }, [back]);

  const change = (next, words = "") => {
    setGone(null);
    keep(next);
    setNews(words);
  };
  const show = (part) => setView({ turn: SHOWS[part] ?? FACE });
  const make = (plan) => {
    const next = startCar(bench, cars, plan);
    if (next === bench) return;
    change(next);
    show("body");
  };
  const fitPart = (plan, part) => {
    change(fit(bench, work, { plan }));
    show(part);
  };
  const goBack = ({ at, plan }) => {
    change(fit(bench, work, { plan }), `${work.name} is how it was ${whenText(at)}. Undo puts it back.`);
    show("body");
  };
  /** Undo or redo, turning to what it changed. */
  const go = (move, verb) => {
    const next = move(bench, work);
    if (next === bench) return;
    const after = next.works.find(({ id }) => id === work.id);
    const parts = differs(work, after);
    const tab = TAB_OF[parts[0]];
    change({ ...next, tab: tab ?? bench.tab }, `${verb} ${stepText(parts)}.`);
    if (tab) show(parts[0] === "number" ? "paint" : parts[0]);
  };
  const saveIt = () => {
    const named = settled();
    const next = onSave((now) => saveCar(now, named, Date.now()), named.id);
    if (next) change({ ...bench, on: named.id, works: named === work ? bench.works : fit(bench, work, { name: named.name }).works }, `${named.name} is saved.`);
  };
  const asSaved = () => {
    const saved = cars.find(({ id }) => id === work.id);
    change(fit(bench, work, { name: saved.name, plan: saved.plan }), `${saved.name} is as you saved it. Undo puts your changes back.`);
    show("body");
  };
  const takeApart = () => {
    const before = { name: work.name, cars, bench };
    const next = clearCar(bench, cars, work.id);
    onSave((now) => now.filter(({ id }) => id !== work.id), next.on);
    change(next);
    setGone(before);
    show("body");
  };
  const open = (tab) => {
    change({ ...bench, on: work.id, tab });
    show(tab);
  };
  /** The car with its name as it's being typed. */
  const settled = () => {
    if (name.id !== work.id) return work;
    const next = tidyCarName(name.text) || nameFor(works.filter(({ id }) => id !== work.id));
    return next === work.name ? work : { ...work, name: next };
  };
  const keepName = () => {
    const named = settled();
    if (named !== work) change(fit(bench, work, { name: named.name }));
    setName({ id: null, text: "" });
  };

  // The usual keys, unless you're typing.
  const onKey = (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || !work) return;
    const key = event.key.toLowerCase();
    if (key === "s") saveIt();
    else if (event.target.tagName === "INPUT") return;
    else if (key === "y" || (key === "z" && event.shiftKey)) go(redo, "Put back");
    else if (key === "z") go(undo, "Undid");
    else return;
    event.preventDefault();
  };
  const latest = useRef(onKey);
  useEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    const listen = (event) => latest.current(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const pieces = gone ? (
    <div role="status" className="flex items-center justify-between gap-3 border-y border-[var(--st-line)] py-3">
      <p className="text-[15px]">{gone.name} is in pieces.</p>
      <button
        type="button"
        onClick={() => {
          onSave(() => gone.cars, gone.bench.on);
          change(gone.bench);
        }}
        className="st-hand st-button"
      >
        Put it back
      </button>
    </div>
  ) : null;

  if (!work) {
    return (
      <section ref={rootRef} aria-label="The Garage" className="mx-auto w-full max-w-[46rem] space-y-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
          <h2 className="text-[15px] font-semibold">The Garage</h2>
        </div>
        {pieces}
        <p className="font-display text-[1.25rem] leading-tight">Nothing in here yet.</p>
        <p className="text-[15px] text-[var(--st-ink-soft)]">Build a car from parts and take it out in Just Drive. All the parts are here from the start.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => make()} className="st-hand st-button st-button-primary">Build a car</button>
          <button type="button" onClick={() => make(anyPlan())} className="st-hand st-button">Surprise me</button>
        </div>
      </section>
    );
  }

  const isNew = !cars.some(({ id }) => id === work.id);
  const saved = work.saved && settled() === work;
  const earlier = earlierOf({ ...cars.find(({ id }) => id === work.id), plan: work.plan });
  const words = carWords(car, work.plan, tried);
  const full = isFull(bench, cars);
  const takeOut = () => onDrive(buildCar(settled()), { turn: facing.current, scroll: rootRef.current?.closest(".st-window-body")?.scrollTop ?? 0 });
  return (
    <section ref={rootRef} aria-label="The Garage" className="mx-auto min-h-[calc(100dvh-11rem)] w-full max-w-[46rem] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="min-w-0 text-center text-[15px] font-semibold">The Garage</h2>
        <button type="button" onClick={takeOut} className="st-hand st-button st-button-primary">Take it out</button>
      </div>
      <Workshop car={car} words={words} view={view} facing={facing} time={time} weather={weather} onPart={open} />
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={name.id === work.id ? name.text : work.name}
          maxLength={LONGEST_CAR_NAME}
          autoComplete="off"
          aria-label="The car’s name"
          onChange={(event) => setName({ id: work.id, text: event.target.value })}
          onBlur={keepName}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="min-h-[2.75rem] min-w-0 flex-1 basis-full rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 font-display text-[1.125rem] sm:basis-[10rem]"
        />
        <button type="button" disabled={!work.past.length} onClick={() => go(undo, "Undid")} className="st-hand st-button">Undo</button>
        <button type="button" disabled={!work.next.length} onClick={() => go(redo, "Put back")} className="st-hand st-button">Redo</button>
        <button type="button" disabled={saved} onClick={saveIt} className="st-hand st-button">Save</button>
      </div>
      <div className="flex min-h-[2.75rem] flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p role="status" className="min-w-0 flex-1 text-[15px] text-[var(--st-ink-soft)]">{news || (saved ? "Saved." : isNew ? "Not in the Garage until you save it. It’ll wait for you here." : "Changed since you saved it. Your changes will wait for you here.")}</p>
        {saved || isNew ? null : <button type="button" onClick={asSaved} className="st-hand st-button">As you saved it</button>}
      </div>
      {pieces}
      <Tabs label="Parts" tabs={BENCH.map(([id, label, [first]]) => [id, label, partName(first, work.plan[first])])} value={bench.tab} onChange={open} wide="sm:grid-cols-6" />
      <div role="tabpanel" id="night-panel" aria-labelledby={`night-tab-${bench.tab}`} className="space-y-4">
        {BENCH.find(([id]) => id === bench.tab)[2].map((part) => <Part key={part} part={part} plan={work.plan} onFit={fitPart} />)}
      </div>
      <div className="border-t border-[var(--st-line)] pt-4">
        <CarAbout car={{ ...car, about: words }}>
          <p className="mt-2 text-[15px] tabular-nums">
            {tried.sixty === null ? "It never sees 60." : `60 in ${tried.sixty.toFixed(1)} seconds.`} {tried.top} miles an hour at most. Stops in {tried.stops} metres. {Math.round(car.weight / 10) * 10} kilos.
          </p>
        </CarAbout>
      </div>
      {earlier.length ? <Earlier name={work.name} versions={earlier} onChoose={goBack} /> : null}
      <div className="space-y-3 border-t border-[var(--st-line)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold">Your cars</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={full} onClick={() => make()} className="st-hand st-button">New car</button>
            <button type="button" disabled={full} onClick={() => make(work.plan)} className="st-hand st-button">Copy this one</button>
            <button type="button" onClick={() => { change(fit(bench, work, { plan: anyPlan() })); show("body"); }} className="st-hand st-button">Surprise me</button>
            <button type="button" onClick={takeApart} className="st-hand st-button">Take it apart</button>
          </div>
        </div>
        <CarGrid label="Your cars" cars={all} value={work.id} onChange={(id) => { change({ ...bench, on: id }); show(bench.tab); }} />
        {full ? <p className="text-[15px] text-[var(--st-ink-soft)]">The Garage is full. Take one apart to make room.</p> : null}
      </div>
    </section>
  );
}
