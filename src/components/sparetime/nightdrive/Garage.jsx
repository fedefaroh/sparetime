import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { Boards, Shelf } from "@/components/sparetime/nightdrive/Boards";
import { whenText } from "@/components/sparetime/nightdrive/Earlier";
import PartTiles from "@/components/sparetime/nightdrive/PartTiles";
import Photographs, { BigPrint, download } from "@/components/sparetime/nightdrive/Photographs";
import Shoot from "@/components/sparetime/nightdrive/Shoot";
import Workshop from "@/components/sparetime/nightdrive/Workshop";
import { useOpened } from "@/components/sparetime/nightdrive/useOpened";
import YourCars from "@/components/sparetime/nightdrive/YourCars";
import { useEditKeys } from "@/components/sparetime/nightdrive/useEditKeys";
import Room from "@/components/sparetime/room/Room";
import { clearCar, differs, earlierOf, fit, isFull, onBench, redo, saveCar, startCar, undo } from "@/lib/night-drive-bench";
import { BENCH, LONGEST_PLATE, LOOKS, MOST_CARS, anyPlan, buildCar, carWords, changeWords, nameFor, partLabel, partOf, tidyCarName, tidyPlate, tryOut } from "@/lib/night-drive-garage";
import { THINGS, createGarage, lookIn, planGarage, thingAt } from "@/lib/night-drive-garage-room";
import { takePrint } from "@/lib/night-drive-develop";
import { Light } from "@/lib/night-drive-light";
import { MOST_PRINTS, addPrint } from "@/lib/night-drive-prints";
import { FIRST_SHOT } from "@/lib/night-drive-shoot";
import { airOf } from "@/lib/night-drive-sky";
import { drawWorkshop } from "@/lib/night-drive-workshop";

// Which way the car turns to show what's being worked on.
const [FACE, SIDE, TAIL] = [2.35, Math.PI / 2, 0.75];
const SHOWS = { shape: FACE, bumper: 2.6, engine: 2.6, driven: SIDE, pipes: TAIL, tyres: SIDE, height: SIDE, springs: SIDE, lights: 2.6, fogs: 2.7, tails: 0.45, plate: 0.45, shade: 2.1, roof: 2.1, panel: 1.9, mark: 1.8, number: 1.8, top: 2, behind: 0.9, aerial: 1.1, charm: FACE };
const partsOf = (tab) => BENCH.find(([id]) => id === tab)[2];
const tabOf = (part) => BENCH.find(([, , parts]) => parts.includes(part))?.[0];
const HOLDS = { number: "mark", plate: "tails" }; // typed beside another part
const SAID = { driven: "what pushes it", top: "what’s on top", behind: "what’s on the back", charm: "what’s on the mirror" };
/** What a step changed, in words: "the headlights", or "a few things". */
const stepText = (parts) => (parts.length > 2 ? "a few things" : parts.map((part) => SAID[part] ?? `the ${partLabel(part).toLowerCase()}`).join(" and "));
const NOTHING = [];

/** How many rows of parts the drawer has room for, and how tall that leaves each picture, in CSS pixels. */
const rowsIn = ({ sill, pane }) => (!sill && pane.h > 108 ? 2 : 1);
const tileHigh = (plan) => {
  const [u, rows] = [plan.scale / 2, rowsIn(plan)];
  return Math.floor((plan.pane.h * plan.scale - 44 - (22 + (rows - 1) * 8) * u) / rows - 24 * u);
};
/** As much of what's said as goes along the foot of the room, stopping where it can. The slate or the drawer has the rest. */
function briefly(text, { w }) {
  const most = Math.floor((w - 14) / 3.55); // letters, at the size the foot is written
  if (text.length <= most) return text;
  const stop = Math.max(text.lastIndexOf(". ", most), text.lastIndexOf(", ", most));
  return stop > 0 ? `${text.slice(0, stop)}.` : text;
}
const ICONS = { undo: "M5 2 2 5l3 3M2 5h6q4 0 4 4t-4 4H5", redo: "M9 2l3 3-3 3M12 5H6Q2 5 2 9t4 4h3" };
/** What it does, as it's chalked on the slate. */
const figures = (car, { sixty, top, stops }) => ({ sixty, top, stops, weight: Math.round(car.weight / 10) * 10 });

/** What's typed rather than chosen: the number to paint on it, or the plate. */
function Typed({ part, plan, onFit }) {
  if (part === "mark" && plan.mark === "number") {
    return (
      <div role="group" aria-label="Number" className="flex items-center gap-2">
        <button type="button" aria-label="One less" disabled={plan.number <= 1} onClick={() => onFit({ number: plan.number - 1 }, "mark")} className="st-hand st-button st-slim">−</button>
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
          className="st-inlay st-bench-number"
        />
        <button type="button" aria-label="One more" disabled={plan.number >= 99} onClick={() => onFit({ number: plan.number + 1 }, "mark")} className="st-hand st-button st-slim">+</button>
      </div>
    );
  }
  if (part !== "tails") return part === "charm" && plan.charm !== "nothing" ? <p className="st-bench-note">You’ll see it from inside, when you’re driving.</p> : null;
  return (
    <label className="flex items-center gap-2 font-semibold">
      {partLabel("plate")}
      <input type="text" value={plan.plate} maxLength={LONGEST_PLATE + 2} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Blank" onChange={(event) => onFit({ plate: tidyPlate(event.target.value) }, "tails")} className="st-inlay st-bench-plate" />
    </label>
  );
}

/** What it does, in chalk: on a slate hung from the beam, or along one over the keys. An arrow is which way your last change took it. */
function Slate({ now, was, along, style }) {
  const lines = [["To 60", "sixty", now.sixty === null ? "Never" : `${now.sixty.toFixed(1)} s`], ["Top", "top", `${now.top} mph`], ["Stops in", "stops", `${now.stops} m`], ["Weighs", "weight", `${now.weight} kg`]];
  const turned = (part) => {
    if (!was || was[part] === now[part]) return null;
    const more = (now[part] ?? Infinity) > (was[part] ?? Infinity);
    return <><i aria-hidden="true" data-up={more} /><span className="sr-only">{more ? "more, " : "less, "}</span></>;
  };
  return <dl className="st-bench-slate" data-along={along || undefined} style={style}>{lines.map(([name, part, words]) => <div key={part}><dt>{name}</dt><dd>{turned(part)}{words}</dd></div>)}</dl>;
}

/** What stands in front of the workshop: the things on the bench, the slate, and the shade they throw. */
function InFront({ room, plan, style }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const context = ref.current.getContext("2d");
    const image = context.createImageData(plan.view.w, plan.view.h);
    room.front(new Uint32Array(image.data.buffer));
    context.putImageData(image, 0, 0);
  }, [room, plan]);
  return <canvas ref={ref} width={plan.view.w} height={plan.view.h} aria-hidden="true" className="st-bench-front" style={style} />;
}

/**
 * The Garage in Just Drive: a window on the car, a shelf under it with everything you can do to it, and the drawer beside them. `cars` is what's saved and `bench` what you're
 * working on, which waits for you but isn't in the Garage until it's saved. `prints` are the photographs you've kept. `back` is how you left it when you
 * took a car out, { turn, part, shot, scroll }, or null. `onSave` and `onPrints` say whether the browser kept it, and `unkept` is true while it won't.
 */
export default function Garage({ cars, bench, prints, unkept, back = null, time, weather, onBench: keep, onSave, onPrints, onBack, onDrive }) {
  const { reduceMotion } = useSparetime();
  const paneRef = useRef(null);
  const canvasRef = useRef(null);
  const driveRef = useRef(null);
  const [part, setPart] = useState(() => (partsOf(bench.tab).includes(back?.part) ? back.part : partsOf(bench.tab)[0]));
  const facing = useRef(back?.turn ?? SHOWS[part]);
  const [turned, setTurned] = useState(() => ({ turn: facing.current }));
  const [open, setOpen] = useState(null); // null while you're building, or "cars", "shoot" or "photographs"
  const [news, setNews] = useState(back ? "Back where you left it." : "");
  const [was, setWas] = useState(null); // what the slate said before the last change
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

  // Back from a drive, everything is where you left it.
  useEffect(() => {
    if (!back) return;
    driveRef.current?.focus({ preventScroll: true });
    const tiles = paneRef.current?.querySelector(".st-night-tiles");
    if (tiles) tiles.scrollLeft = back.scroll ?? 0;
  }, [back]);

  const change = (next, words = "") => {
    setGone(null);
    setWas(car && next.on === bench.on ? figures(car, tried) : null);
    keep(next);
    setNews(words);
  };
  const show = (one) => setTurned({ turn: SHOWS[one] ?? FACE });
  const goTo = (next) => {
    setOpen(next);
    setNews("");
    setLost(null);
  };
  const make = (plan) => {
    const next = startCar(bench, cars, plan);
    if (next === bench) return;
    change(next, "A new one. Save it to keep it in the Garage.");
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
    change({ ...bench, on: named.id, works: named === work ? bench.works : fit(bench, work, { name: named.name }).works }, kept ? `${named.name} is saved.` : "Not kept once Sparetime is closed.");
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
    setTurned({ turn: print.shot.turn });
    setNews("Everything’s where it was when you took it.");
  };

  useEditKeys({ on: Boolean(work) && (!open || open === "cars"), onSave: () => saveIt(), onUndo: () => go(undo, "Undid"), onRedo: () => go(redo, "Put back") });
  const stepBack = () => goTo(open === "photographs" && work ? "shoot" : null); // the way back and Escape do this first
  const photographs = <Photographs prints={prints} seen={seen} gone={lost} onSee={(id) => { setSeenId(id); setNews(""); }} onLetGo={letGo} onPutBack={putBack} onSetUp={work ? setUpAgain : null} />;
  const mode = open ?? (work ? null : "empty");
  const planOf = useCallback((w, h) => planGarage(w, h, mode), [mode]);
  const draw = useCallback((plan) => createGarage(plan, car), [car]);
  const isNew = !cars.some(({ id }) => id === work?.id);
  const saved = Boolean(work?.saved) && settled() === work;
  const words = work ? carWords(car, work.plan, tried) : "";
  const { label, options } = partOf(part);
  const now = work ? figures(car, tried) : null;
  const resting = {
    shoot: "Drag to turn it, or to raise the camera.",
    photographs: `${prints.length} of ${MOST_PRINTS} kept.`,
    empty: `Room for ${MOST_CARS}.`,
  }[mode] ?? `${now.sixty === null ? "Never sees 60" : `60 in ${now.sixty.toFixed(1)} s`}. ${now.top} mph. ${now.weight} kg.`;
  const said = news || (unkept ? "This browser isn’t keeping your changes." : "");
  const title = { cars: "Your cars", shoot: "Photograph it", photographs: "Photographs" }[open] ?? "The Garage";
  const takeOut = () => onDrive(buildCar(settled()), { turn: facing.current, part, shot, scroll: paneRef.current?.querySelector(".st-night-tiles")?.scrollLeft ?? 0 });
  const pick = (id) => {
    if (id === "camera") goTo("shoot");
    else choosePart(partsOf(id)[0]);
  };
  const keysFor = (tight, tiny) => ({
    undo: { label: "Undo", disabled: !work?.past.length, onClick: () => go(undo, "Undid") },
    redo: { label: "Redo", disabled: !work?.next.length, onClick: () => go(redo, "Put back") },
    save: work ? { label: saved ? "Saved" : "Save", disabled: saved, onClick: saveIt } : { label: "Surprise me", words: tight ? "Surprise" : null, onClick: () => make(anyPlan()) },
    all: { label: `Photographs${prints.length ? `, ${prints.length}` : ""}`, words: tight ? "Photos" : null, disabled: !prints.length, onClick: () => goTo("photographs") },
    go: {
      shoot: { label: "Take it", disabled: busy, soft: true, onClick: take },
      photographs: { label: "Save as a picture", words: tight ? "Save it" : null, disabled: !seen, onClick: async () => setNews(await download(seen)) },
      empty: { label: "Build a car", onClick: () => make() },
    }[mode] ?? { label: "Take it out", words: tiny ? "Drive" : null, onClick: takeOut },
  });
  return (
    <Room programId="night-drive" title="Night Drive" heading={title} goesTo="Just Drive" hour="lamp" planOf={planOf} draw={draw} says={(plan) => briefly(said, plan) || (!mode && plan.slate ? briefly(words, plan) : resting)} onStep={() => open && stepBack} onClose={onBack}>
      {({ plan, place, room }) => {
        const { view, wide, tight, tag, scale } = plan;
        const framed = { ...view, h: view.h - plan.deep }; // a photograph stands clear of what's on the bench
        const look = lookIn(plan, car);
        return (
          <>
            <p role="status" className="sr-only">{said}</p>
            {open === "photographs" ? <div className="st-night-workshop" style={place(framed)}><BigPrint print={seen} /></div> : work ? (
              <Standing
                key={shooting ? "standing for it" : "standing"}
                car={car}
                label={`${work.name}. ${words} Arrow keys turn it.${shooting ? " Enter takes the photograph." : ""}`}
                shot={shooting ? shot : null}
                look={look}
                time={time}
                weather={weather}
                place={{ ...place(shooting ? framed : view), "--clear": plan.hung && view.h < plan.hung.h + plan.deep + 26 ? `${plan.hung.w * scale}px` : "0px" }} // the camera hangs where the arrow would be
                view={turned}
                facing={facing}
                prints={wall}
                thingAt={(x, y) => thingAt(view, look, x * view.w, y * view.h)}
                nameOf={(id) => THINGS.find(([each]) => each === id)[1]}
                onThing={pick}
                onPart={shooting ? null : choosePart}
                onShot={shooting ? changeShot : null}
                onTake={shooting ? take : null}
                canvasRef={canvasRef}
              />
            ) : <EmptyFloor time={time} weather={weather} plan={plan} look={look} style={place(view)} prints={wall} />}
            {shooting || open === "photographs" || plan.sill ? null : <InFront room={room} plan={plan} style={place(view)} />}
            {plan.slate && now ? <Slate now={now} was={was} along={plan.sill} style={place(plan.sill ? plan.slate : { x: plan.slate.x + 9, y: plan.slate.y + 6, w: plan.slate.w - 18, h: plan.slate.h - 12 })} /> : null}
            {tag && work ? (
              <button type="button" aria-label={`${work.name}. Your cars`} onClick={() => goTo("cars")} className="st-hand st-room-back" style={place(tag)}>
                {tag.w < 30 ? (
                  <svg viewBox="0 0 18 12" aria-hidden="true" className="st-bench-icon"><path d="M1 9V6l3-1 2-4h6l3 4 2 1v3h-2a2 2 0 0 1-4 0H7a2 2 0 0 1-4 0zM7 2 6 5h6l-1.500-3z" fill="currentColor" fillRule="evenodd" /></svg>
                ) : <Cut key={`${work.name} ${tag.w}`} room={tag.w * scale - 14} short="Cars">{tight ? "Cars" : work.name}</Cut>}
              </button>
            ) : null}
            {plan.things.length ? <Shelf label="On the bench" slots={plan.things} plan={plan} place={place} onPick={pick} names={THINGS.slice(0, plan.things.length).map(([id, name]) => [id, name, { "aria-current": (id === "camera" ? shooting || open === "photographs" : !open && bench.tab === id) || undefined, "aria-controls": "night-panel" }])} /> : null}
            {plan.hung && work ? <button type="button" aria-label="Photograph it" onClick={() => goTo("shoot")} className="st-hand st-bench-hung" style={place(plan.hung)}><span className="st-cut">Photo</span></button> : null}
            {mode ? (
              <Boards ref={paneRef} key={`boards ${mode}`} style={place(plan.pane)}>
                {said && briefly(said, plan) !== said ? <p aria-hidden="true" className="font-semibold">{said}</p> : null}
                {open === "photographs" ? photographs : null}
                {shooting ? <Shoot car={car} shot={shot} onChange={changeShot} /> : null}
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
                    onEarlier={({ at, plan: before }) => { change(fit(bench, work, { plan: before }), `${work.name} is how it was ${whenText(at)}. Undo puts it back.`); show("shape"); }}
                    onAsSaved={asSaved}
                  />
                ) : null}
                {mode === "empty" ? (
                  <>
                    <h2>Nothing in here yet.</h2>
                    <p>Build a car from parts and take it out in Just Drive. All the parts are here from the start.</p>
                    {gone ? <button type="button" onClick={putTogether} className="st-hand st-button">Put {gone.name} back</button> : null}
                    {prints.length ? <button type="button" onClick={() => goTo("photographs")} className="st-hand st-button">Photographs, {prints.length}</button> : null}
                  </>
                ) : null}
              </Boards>
            ) : (
              <div ref={paneRef} id="night-panel" className="st-bench-pane" data-sill={plan.sill || undefined} data-two={rowsIn(plan) > 1 ? "true" : undefined} style={{ ...place(plan.pane), "--tile": `${tileHigh(plan)}px` }}>
                <div className="st-bench-which">
                  <div role="group" aria-label="Which part">
                    {partsOf(bench.tab).map((one) => <button key={one} type="button" aria-pressed={one === part} onClick={() => choosePart(one)} className="st-hand"><span className="st-cut">{partOf(one).label}</span></button>)}
                  </div>
                  <Typed part={part} plan={work.plan} onFit={fitPart} />
                  {wide && !plan.sill && said ? <p aria-hidden="true">{said}</p> : null}
                </div>
                <PartTiles part={part} label={label} options={options} plan={work.plan} onFit={fitPart} />
              </div>
            )}
            {Object.entries(plan.keys).map(([id, box]) => {
              const { label: name, words: short, disabled, soft, onClick } = keysFor(tight, plan.w < 180)[id];
              return (
                <div key={id} style={place(box)}>
                  <button ref={id === "go" ? driveRef : undefined} type="button" data-pad-start={id === "go" && !mode ? "" : undefined} aria-label={ICONS[id] || short ? name : undefined} disabled={disabled && !soft} aria-disabled={soft && disabled ? true : undefined} onClick={onClick} className={`st-hand st-button st-night-key ${id === "go" ? "st-night-go" : ""}`}>
                    {ICONS[id] ? <svg viewBox="0 0 14 14" aria-hidden="true" className="st-bench-icon"><path d={ICONS[id]} fill="none" stroke="currentColor" strokeWidth="2.2" /></svg> : short ?? name}
                  </button>
                </div>
              );
            })}
          </>
        );
      }}
    </Room>
  );
}

/** The car where it stands: in the workshop while you build, seen past the bench, or wherever the photograph is. */
function Standing({ shot, look, time, weather, place, view, ...rest }) {
  const { up, near, low, aside } = look;
  const building = useMemo(() => ({ ...FIRST_SHOT, time, weather, up, near, low, aside }), [time, weather, up, near, low, aside]);
  return <div style={place}><Workshop {...rest} view={view} shot={shot ?? building} /></div>;
}

/** The workshop with nothing standing in it. */
function EmptyFloor({ time, weather, plan, look, style, prints }) {
  const ref = useRef(null);
  const fine = plan.scale / 1.5;
  const [w, h] = [Math.round(plan.view.w * fine), Math.round(plan.view.h * fine)];
  const { up, near, low, aside } = look;
  useLayoutEffect(() => {
    const picture = new Light(w, h);
    drawWorkshop(picture, null, { up, near, low, aside, still: true, air: airOf(time, weather), prints: prints.filter(Boolean) });
    picture.show(ref.current.getContext("2d"));
  }, [w, h, up, near, low, aside, time, weather, prints]);
  return <canvas ref={ref} width={w} height={h} role="img" aria-label="The workshop, with nobody’s car in it." style={style} />;
}
