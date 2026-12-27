import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { whenText } from "@/components/sparetime/nightdrive/Earlier";
import PartTiles from "@/components/sparetime/nightdrive/PartTiles";
import Photographs, { BigPrint } from "@/components/sparetime/nightdrive/Photographs";
import Shoot, { Switch } from "@/components/sparetime/nightdrive/Shoot";
import Workshop from "@/components/sparetime/nightdrive/Workshop";
import { useOpened } from "@/components/sparetime/nightdrive/useOpened";
import YourCars from "@/components/sparetime/nightdrive/YourCars";
import { useEditKeys } from "@/components/sparetime/nightdrive/useEditKeys";
import { clearCar, differs, earlierOf, fit, isFull, onBench, redo, saveCar, startCar, undo } from "@/lib/night-drive-bench";
import { BENCH, LONGEST_PLATE, LOOKS, anyPlan, buildCar, carWords, changeWords, nameFor, partLabel, partOf, tidyCarName, tidyPlate, tryOut } from "@/lib/night-drive-garage";
import { takePrint } from "@/lib/night-drive-develop";
import { MOST_PRINTS, addPrint } from "@/lib/night-drive-prints";
import { FIRST_SHOT } from "@/lib/night-drive-shoot";

// Which way the car turns to show what's being worked on.
const [FACE, SIDE, TAIL] = [2.35, Math.PI / 2, 0.75];
const SHOWS = { shape: FACE, bumper: 2.6, engine: 2.6, driven: SIDE, pipes: TAIL, tyres: SIDE, height: SIDE, springs: SIDE, lights: 2.6, fogs: 2.7, tails: 0.45, plate: 0.45, shade: 2.1, roof: 2.1, panel: 1.9, mark: 1.8, number: 1.8, top: 2, behind: 0.9, aerial: 1.1, charm: FACE };
const partsOf = (tab) => BENCH.find(([id]) => id === tab)[2];
const tabOf = (part) => BENCH.find(([, , parts]) => parts.includes(part))?.[0];
const HOLDS = { number: "mark", plate: "tails" }; // typed beside another part
const SAID = { driven: "what pushes it", top: "what’s on top", behind: "what’s on the back", charm: "what’s on the mirror" };
/** What a step changed, in words: "the headlights", or "a few things". */
const stepText = (parts) => (parts.length > 2 ? "a few things" : parts.map((part) => SAID[part] ?? `the ${partLabel(part).toLowerCase()}`).join(" and "));
const NEAR = 1.14; // how close you stand while you're working on it
const NOTHING = [];

const FIELD = "min-h-[2.75rem] rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] text-center";

/** What's typed rather than chosen: the number to paint on it, or the plate. */
function Typed({ part, plan, onFit }) {
  if (part === "mark" && plan.mark === "number") {
    return (
      <div role="group" aria-label="Number" className="flex items-center gap-2">
        <button type="button" aria-label="One less" disabled={plan.number <= 1} onClick={() => onFit({ number: plan.number - 1 }, "mark")} className="st-hand st-button min-w-[2.75rem]">−</button>
        <input
          type="text"
          inputMode="numeric"
          aria-label="Number, from 1 to 99"
          value={plan.number}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const number = Number(event.target.value.replace(/\D/g, "").slice(-2));
            if (number) onFit({ number }, "mark");
          }}
          className={`${FIELD} w-14 text-base tabular-nums`}
        />
        <button type="button" aria-label="One more" disabled={plan.number >= 99} onClick={() => onFit({ number: plan.number + 1 }, "mark")} className="st-hand st-button min-w-[2.75rem]">+</button>
      </div>
    );
  }
  if (part !== "tails") return part === "charm" && plan.charm !== "nothing" ? <p className="text-[15px] text-[var(--st-ink-soft)]">You’ll see it from inside, when you’re driving.</p> : null;
  return (
    <label className="flex items-center gap-2 text-[15px] font-semibold">
      {partLabel("plate")}
      <input type="text" value={plan.plate} maxLength={LONGEST_PLATE + 2} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Blank" onChange={(event) => onFit({ plate: tidyPlate(event.target.value) }, "tails")} className={`${FIELD} w-32 px-3 font-display text-[1.125rem]`} />
    </label>
  );
}

/**
 * The Garage in Just Drive: one car in the middle of it, and everything you can do to it underneath. `cars` is what's saved and `bench` what you're
 * working on, which waits for you but isn't in the Garage until it's saved. `prints` are the photographs you've kept. `back` is how you left it when you
 * took a car out, { turn, part, shot, scroll }, or null. `onSave` and `onPrints` say whether the browser kept it, and `unkept` is true while it won't.
 */
export default function Garage({ cars, bench, prints, unkept, back = null, time, weather, onBench: keep, onSave, onPrints, onBack, onDrive }) {
  const { reduceMotion } = useSparetime();
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const driveRef = useRef(null);
  const [part, setPart] = useState(() => (partsOf(bench.tab).includes(back?.part) ? back.part : partsOf(bench.tab)[0]));
  const facing = useRef(back?.turn ?? SHOWS[part]);
  const [view, setView] = useState(() => ({ turn: facing.current }));
  const [open, setOpen] = useState(null); // null while you're building, or "cars", "shoot" or "photographs"
  const [news, setNews] = useState(back ? "Back where you left it." : "");
  const [gone, setGone] = useState(null); // { name, cars, bench } from before a car was taken apart
  const [name, setName] = useState({ id: null, text: "" }); // while it's being typed
  const [shot, setShot] = useState(() => back?.shot ?? { ...FIRST_SHOT, time, weather });
  const [seenId, setSeenId] = useState(null);
  const [lost, setLost] = useState(null); // a photograph just let go
  const [busy, setBusy] = useState(false);
  const works = useMemo(() => onBench(bench, cars), [bench, cars]);
  const work = works.find(({ id }) => id === bench.on) ?? works[0] ?? null;
  const all = useMemo(() => works.map(buildCar), [works]);
  const car = all.find(({ id }) => id === work?.id) ?? null;
  const tried = useMemo(() => (car ? tryOut(car) : null), [car]);
  const pinned = useMemo(() => (prints.length ? prints.slice(0, 3) : NOTHING), [prints]);
  const wall = useOpened(pinned);
  const seen = prints.find(({ id }) => id === seenId) ?? prints[0] ?? null;
  const shooting = open === "shoot";
  const building = useMemo(() => ({ ...FIRST_SHOT, time, weather, up: 1.55, near: NEAR }), [time, weather]);

  // Back from a drive, everything is where you left it.
  useEffect(() => {
    if (!back) return;
    driveRef.current?.focus({ preventScroll: true });
    const window = rootRef.current?.closest(".st-window-body");
    if (window) window.scrollTop = back.scroll ?? 0;
  }, [back]);

  const change = (next, words = "") => {
    setGone(null);
    keep(next);
    setNews(words);
  };
  const show = (one) => setView({ turn: SHOWS[one] ?? FACE });
  const goTo = (next) => {
    setOpen(next);
    setNews("");
    setLost(null);
  };
  const make = (plan) => {
    const next = startCar(bench, cars, plan);
    if (next === bench) return;
    change(next, "A new one. It isn’t in the Garage until you save it. It’ll wait for you here.");
    show("shape");
  };
  const fitPart = (plan, one) => {
    const next = fit(bench, work, { plan });
    if (next === bench) return;
    const after = buildCar(next.works.find(({ id }) => id === work.id));
    change(next, LOOKS.includes(one) || plan.plate !== undefined || plan.number !== undefined ? "Only how it looks." : changeWords(car, after) || "Drives the same.");
    show(one);
  };
  const choosePart = (one) => {
    setOpen(null);
    setPart(one);
    setNews("");
    show(one);
    const tab = tabOf(one);
    if (tab !== bench.tab) keep({ ...bench, on: work.id, tab });
  };
  /** Undo or redo, turning to what it changed. */
  const go = (move, verb) => {
    const next = move(bench, work);
    if (next === bench) return;
    const parts = differs(work, next.works.find(({ id }) => id === work.id));
    const first = parts.map((each) => HOLDS[each] ?? each).find(tabOf);
    change({ ...next, tab: first ? tabOf(first) : bench.tab }, `${verb} ${stepText(parts)}.`);
    if (first) {
      setPart(first);
      show(parts[0]);
    }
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
  const saveIt = () => {
    const named = settled();
    const kept = onSave((now) => saveCar(now, named, Date.now()), named.id);
    change({ ...bench, on: named.id, works: named === work ? bench.works : fit(bench, work, { name: named.name }).works }, kept ? `${named.name} is saved.` : "This browser won’t keep it once Sparetime is closed.");
  };
  const asSaved = () => {
    const saved = cars.find(({ id }) => id === work.id);
    change(fit(bench, work, { name: saved.name, plan: saved.plan }), `${saved.name} is as you saved it. Undo puts your changes back.`);
    show("shape");
  };
  const takeApart = () => {
    const before = { name: work.name, cars, bench };
    const next = clearCar(bench, cars, work.id);
    onSave((now) => now.filter(({ id }) => id !== work.id), next.on);
    change(next, `${before.name} is in pieces.`);
    setGone(before);
    show("shape");
  };
  const putTogether = () => {
    onSave(() => gone.cars, gone.bench.on);
    change(gone.bench, `${gone.name} is back in one piece.`);
  };

  const changeShot = useCallback((part) => {
    setShot((was) => ({ ...was, ...(typeof part === "function" ? part(was) : part) }));
    setNews("");
  }, []);
  const take = async () => {
    if (busy) return;
    const full = `That’s ${MOST_PRINTS}, which is all it holds. Let one go to take another.`;
    if (prints.length >= MOST_PRINTS) {
      setNews(full);
      return;
    }
    setBusy(true);
    try {
      const print = await takePrint(work, { ...shot, turn: facing.current }, Date.now(), wall.filter(Boolean));
      // Another tab may have taken some since.
      let next = [];
      const kept = onPrints((now) => (next = addPrint(now, print)));
      setSeenId(print.id);
      if (!next.includes(print)) setNews(full);
      else setNews(kept ? `Kept with your photographs. ${next.length} of ${MOST_PRINTS}.` : "This browser won’t keep it once Sparetime is closed. Save it as a picture, from Photographs.");
      if (!reduceMotion) for (const canvas of canvasRef.current?.parentElement.querySelectorAll("canvas") ?? []) canvas.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
    } catch {
      setNews("That photograph couldn’t be taken.");
    }
    setBusy(false);
  };
  const letGo = (print) => {
    const next = prints[prints.indexOf(print) + 1] ?? prints[prints.indexOf(print) - 1];
    const kept = onPrints((now) => now.filter(({ id }) => id !== print.id));
    setSeenId(next?.id ?? null);
    setLost(print);
    setNews(kept ? "Gone. Put it back if you didn’t mean it." : "Gone for now, but this browser isn’t keeping changes, so it’ll be back next time.");
  };
  const putBack = () => {
    onPrints((now) => addPrint(now, lost));
    setSeenId(lost.id);
    setLost(null);
    setNews("");
  };
  const setUpAgain = (print) => {
    const same = works.find((one) => one.name === print.name);
    if (same && same.id !== work.id) keep({ ...bench, on: same.id });
    goTo("shoot");
    setShot(print.shot);
    setView({ turn: print.shot.turn });
    setNews("Everything’s where it was when you took it.");
  };

  useEditKeys({ on: Boolean(work) && (!open || open === "cars"), onSave: () => saveIt(), onUndo: () => go(undo, "Undid"), onRedo: () => go(redo, "Put back") });
  // Escape goes back a step first. After that it closes the window, as it does everywhere.
  const back1 = () => goTo(open === "photographs" && work ? "shoot" : null);
  const onKeyDown = (event) => {
    if (event.key !== "Escape" || !open || event.defaultPrevented) return;
    event.preventDefault();
    back1();
    canvasRef.current?.focus({ preventScroll: true });
  };

  const photographs = <Photographs prints={prints} seen={seen} gone={lost} onSee={(id) => { setSeenId(id); setNews(""); }} onLetGo={letGo} onPutBack={putBack} onSetUp={work ? setUpAgain : null} onSay={setNews} />;
  if (!work) {
    return (
      <section ref={rootRef} aria-label="The Garage" onKeyDown={onKeyDown} className="st-night-garage">
        <div className="st-night-garage-in">
          <div className="flex items-center gap-3">
            <button type="button" onClick={open ? back1 : onBack} className="st-hand st-button">Back</button>
            <h2 className="text-[15px] font-semibold">{open ? "Photographs" : "The Garage"}</h2>
          </div>
          {open ? (
            <>
              <div className="st-night-workshop"><BigPrint print={seen} /></div>
              <p role="status" className="st-night-status">{news || `${prints.length} of ${MOST_PRINTS} kept.`}</p>
              <div className="st-night-foot">{photographs}</div>
            </>
          ) : (
            <div className="mx-auto w-full max-w-[46rem] space-y-4">
              {gone ? (
                <div role="status" className="flex items-center justify-between gap-3 border-y border-[var(--st-line)] py-3">
                  <p className="text-[15px]">{gone.name} is in pieces.</p>
                  <button type="button" onClick={putTogether} className="st-hand st-button">Put it back</button>
                </div>
              ) : null}
              <p className="font-display text-[1.25rem] leading-tight">Nothing in here yet.</p>
              <p className="text-[15px] text-[var(--st-ink-soft)]">Build a car from parts and take it out in Just Drive. All the parts are here from the start.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => make()} className="st-hand st-button st-button-primary">Build a car</button>
                <button type="button" onClick={() => make(anyPlan())} className="st-hand st-button">Surprise me</button>
                {prints.length ? <button type="button" onClick={() => goTo("photographs")} className="st-hand st-button">Photographs, {prints.length}</button> : null}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  const isNew = !cars.some(({ id }) => id === work.id);
  const saved = work.saved && settled() === work;
  const words = carWords(car, work.plan, tried);
  const { label, options } = partOf(part);
  const resting = {
    shoot: "Drag the car to turn it. Drag up or down to raise or lower the camera.",
    photographs: `${prints.length} of ${MOST_PRINTS} kept.`,
  }[open] ?? `${tried.sixty === null ? "Never sees 60" : `60 in ${tried.sixty.toFixed(1)} seconds`}. ${tried.top} mph at most. Stops in ${tried.stops} metres. ${Math.round(car.weight / 10) * 10} kilos.`;
  const title = { cars: "Your cars", shoot: "Photograph it", photographs: "Photographs" }[open] ?? "The Garage";
  const takeOut = () => onDrive(buildCar(settled()), { turn: facing.current, part, shot, scroll: rootRef.current?.closest(".st-window-body")?.scrollTop ?? 0 });
  return (
    <section ref={rootRef} aria-label="The Garage" onKeyDown={onKeyDown} className="st-night-garage">
      <div className="st-night-garage-in">
        <div className="st-night-garage-top">
          <div className="flex min-w-0 gap-2">
            <button type="button" onClick={open ? back1 : onBack} className="st-hand st-button">Back</button>
            {open ? null : <button type="button" aria-label={`${work.name}. Your cars`} onClick={() => goTo("cars")} className="st-hand st-button min-w-0"><span className="st-night-wide truncate">{work.name}</span><span className="st-night-narrow">Cars</span><span aria-hidden="true">▾</span></button>}
          </div>
          <h2 className={`min-w-0 text-center text-[15px] font-semibold ${shooting || open === "photographs" ? "" : "st-night-wide"}`}>{title}</h2>
          <div className="flex justify-end gap-2">
            {shooting || open === "photographs" ? null : (
              <>
                <button type="button" onClick={() => goTo("shoot")} className="st-hand st-button"><span className="st-night-wide">Photograph it</span><span className="st-night-narrow">Photo</span></button>
                <button ref={driveRef} type="button" onClick={takeOut} className="st-hand st-button st-button-primary"><span className="st-night-wide">Take it out</span><span className="st-night-narrow">Drive</span></button>
              </>
            )}
          </div>
        </div>
        {open === "photographs" ? <div className="st-night-workshop"><BigPrint print={seen} /></div> : (
          <Workshop
            key={shooting ? "shoot" : "build"}
            car={car}
            label={`${work.name}. ${words} Arrow keys turn it.${shooting ? " Enter takes the photograph." : ""}`}
            shot={shooting ? shot : building}
            view={view}
            facing={facing}
            prints={wall}
            onPart={shooting ? null : choosePart}
            onShot={shooting ? changeShot : null}
            onTake={shooting ? take : null}
            canvasRef={canvasRef}
          />
        )}
        <p role="status" className="st-night-status">{news || (unkept ? "This browser isn’t keeping your changes." : resting)}</p>
        <div className={`st-night-foot ${shooting || open === "photographs" ? "st-night-foot-low" : ""}`}>
          {open === "photographs" ? photographs : null}
          {shooting ? <Shoot car={car} shot={shot} count={prints.length} busy={busy} onChange={changeShot} onPhotographs={() => goTo("photographs")} onTake={take} /> : null}
          {open === "cars" ? (
            <YourCars
              works={works}
              cars={all}
              work={work}
              words={words}
              name={{ text: name.id === work.id ? name.text : work.name, onType: (text) => setName({ id: work.id, text }), onDone: keepName }}
              full={isFull(bench, cars)}
              earlier={earlierOf({ ...cars.find(({ id }) => id === work.id), plan: work.plan })}
              changed={!saved && !isNew}
              gone={gone?.name}
              onChoose={(id) => { change({ ...bench, on: id }); show("shape"); }}
              onNew={() => make()}
              onCopy={() => make(work.plan)}
              onSurprise={() => { change(fit(bench, work, { plan: anyPlan() }), "Undo puts it back."); show("shape"); }}
              onApart={takeApart}
              onPutBack={putTogether}
              onEarlier={({ at, plan }) => { change(fit(bench, work, { plan }), `${work.name} is how it was ${whenText(at)}. Undo puts it back.`); show("shape"); }}
              onAsSaved={asSaved}
            />
          ) : null}
          {open ? null : (
            <>
              <div className="st-night-line">
                <Switch label="Parts of the car" options={BENCH} value={bench.tab} onChange={(tab) => choosePart(partsOf(tab)[0])} />
                <div className="st-night-steps">
                  <button type="button" disabled={!work.past.length} onClick={() => go(undo, "Undid")} className="st-hand st-button">Undo</button>
                  <button type="button" disabled={!work.next.length} onClick={() => go(redo, "Put back")} className="st-hand st-button">Redo</button>
                  <button type="button" disabled={saved} onClick={saveIt} className="st-hand st-button">{saved ? "Saved" : "Save"}</button>
                </div>
              </div>
              <div className="st-night-line st-night-which-line">
                <div role="group" aria-label="Which part" className="st-night-which">
                  {partsOf(bench.tab).map((one) => <button key={one} type="button" aria-pressed={one === part} onClick={() => choosePart(one)} className="st-hand">{partOf(one).label}</button>)}
                </div>
                <Typed part={part} plan={work.plan} onFit={fitPart} />
              </div>
              <PartTiles part={part} label={label} options={options} plan={work.plan} onFit={fitPart} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
