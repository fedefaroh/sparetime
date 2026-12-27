import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Earlier, { whenText } from "@/components/sparetime/nightdrive/Earlier";
import Picture from "@/components/sparetime/nightdrive/Picture";
import RoadMap, { SmallMap } from "@/components/sparetime/nightdrive/RoadMap";
import RoadPanel, { climbText, turnText } from "@/components/sparetime/nightdrive/RoadPanel";
import Tabs from "@/components/sparetime/nightdrive/Tabs";
import { useEditKeys } from "@/components/sparetime/nightdrive/useEditKeys";
import { SURFACES } from "@/lib/night-drive-laid";
import {
  LONGEST_ROAD_NAME, MOST_PIECES, SIDES, TEMPLATES, addAfter, bendTo, canDrive, copyOf, copyPiece, crossingsOf, endsOf, homeward, joinUp, kindsOf, levelOut, movePiece, namesOf, problemsOf, putThing, reshape, roadOf, takeOut,
} from "@/lib/night-drive-maker";
import { ROADS } from "@/lib/night-drive-roads";
import { TABLE, roadNameFor, roads, stepOf, tidyRoadName } from "@/lib/night-drive-table";

const inside = (name) => name.replace(/^The /, "the ");
const milesOf = (plan) => `${(homeward(plan).long / 1609.3).toFixed(1)} miles`;
const lastOwn = ({ pieces }) => (pieces.findLast(({ join }) => !join) ?? pieces.at(-1)).id;

/** One road to pick, with its map. */
function MapButton({ plan, name, lines, pressed, onClick }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={`st-hand flex min-w-0 flex-col overflow-hidden rounded-[var(--st-radius-lg)] border text-left ${pressed ? "st-on" : "border-[var(--st-border-strong)] bg-[var(--st-surface)] hover:bg-[var(--st-hover)]"}`}>
      <SmallMap plan={plan} />
      <span className="block px-2.5 py-2">
        <span className="block text-[15px] font-semibold leading-snug">{name}</span>
        {lines.map((line) => <span key={line} className="block text-sm font-normal tabular-nums text-[var(--st-ink-soft)]">{line}</span>)}
      </span>
    </button>
  );
}

/** Where a new road begins: from nothing, from one that's half made, or from one of the valley's own. */
function Begin({ onBegin }) {
  const starts = useMemo(() => TEMPLATES.map((one) => ({ ...one, made: one.plan() })), []);
  const copies = useMemo(() => ROADS.map(({ id, name }) => ({ id, name, made: copyOf(id) })), []);
  return (
    <>
      <div role="group" aria-label="Begin with" className="space-y-2">
        <h3 className="text-[15px] font-semibold">Begin with</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {starts.map(({ id, name, about, made }) => <MapButton key={id} plan={made} name={name} lines={[about]} onClick={() => onBegin(made)} />)}
        </div>
      </div>
      <div role="group" aria-label="Or a copy of one in the valley" className="space-y-2">
        <h3 className="text-[15px] font-semibold">Or a copy of one in the valley</h3>
        <p className="text-[15px] text-[var(--st-ink-soft)]">The road itself stays as it is, whatever you do to yours.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {copies.map(({ id, name, made }) => <MapButton key={id} plan={made} name={name} lines={[milesOf(made)]} onClick={() => onBegin(made, `My ${name.replace(/^The /, "")}`)} />)}
        </div>
      </div>
    </>
  );
}

/**
 * The Road Maker in Just Drive: your roads, and a table to work on one of them at. `saved` is what's saved and `table`
 * what you're working on, which waits for you but can't be chosen in Just Drive until it's saved. `back` is how you
 * left it when you went for a drive, { piece, thing, close, scroll }, or null. `car` is what the pictures show.
 */
export default function RoadMaker({ saved, table, back = null, car, time, weather, onTable: keep, onSave, onBack, onDrive }) {
  const rootRef = useRef(null);
  const [picked, setPicked] = useState(back?.piece ?? null); // which piece, by its id
  const [thing, setThing] = useState(back?.thing ?? null); // which of the things beside it
  const [close, setClose] = useState(back?.close ?? false);
  const [news, setNews] = useState("");
  const [gone, setGone] = useState(null); // { name, saved, table } from before a road was let go
  const [name, setName] = useState({ id: null, text: "" }); // while it's being typed
  const [live, setLive] = useState(null); // the road while its ring is being dragged
  const [beginning, setBeginning] = useState(false);
  const stroke = useRef(null); // what's being slid, so it's one change
  const works = useMemo(() => roads.all(table, saved), [table, saved]);
  const work = works.find(({ id }) => id === table.on) ?? works[0] ?? null;
  const plan = work?.plan ?? null;
  const names = useMemo(() => (plan ? namesOf(plan) : []), [plan]);
  const problems = useMemo(() => (plan ? problemsOf(plan) : []), [plan]);
  const crosses = useMemo(() => (plan ? crossingsOf(plan).length > 0 : false), [plan]);
  const way = useMemo(() => (work ? roadOf(work) : null), [work]);
  const place = plan ? Math.max(0, plan.pieces.findIndex(({ id }) => id === (picked ?? lastOwn(plan)))) : 0;
  const piece = plan?.pieces[place];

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
  const pick = (id) => {
    stroke.current = null;
    setPicked(id);
    setThing(null);
  };
  /** The next plan. `key` is what's being slid: more of the same is the same change. */
  const put = (next, { key = null, words = "", id = piece.id } = {}) => {
    const going = key !== null && stroke.current === `${work.id}/${id}/${key}`;
    change(roads.change(table, work, { name: work.name, plan: next }, going), words);
    stroke.current = key && `${work.id}/${id}/${key}`;
    setPicked(id);
  };
  const shape = (part, key = null) => put(reshape(plan, piece.id, part), { key });
  const rest = () => {
    stroke.current = null;
  };
  const begin = (from, called = null) => {
    const next = roads.start(table, saved, from, called);
    if (next === table) return;
    change({ ...next, tab: from.pieces.length > 1 ? table.tab : "add" });
    pick(from.pieces.length > 1 ? from.pieces[0].id : null);
    setClose(false);
    setBeginning(false);
    const window = rootRef.current?.closest(".st-window-body");
    if (window) window.scrollTop = 0;
  };
  const add = ([next, id]) => {
    if (id === null) return;
    put(next, { id });
    setThing(null);
  };
  /** Undo or redo, going to what it changed. */
  const go = (move, verb) => {
    const next = move(table, work);
    if (next === table) return;
    const { id, tab, text } = stepOf(work, next.works.find((one) => one.id === work.id));
    change({ ...next, tab: tab ?? table.tab }, `${verb} ${text}.`);
    if (id !== null && id !== piece.id) pick(id);
  };
  /** The road with its name as it's being typed. */
  const settled = () => {
    if (name.id !== work.id) return work;
    const next = tidyRoadName(name.text) || roadNameFor(works.filter(({ id }) => id !== work.id));
    return next === work.name ? work : { ...work, name: next };
  };
  const withName = (named) => (named === work ? table : roads.change(table, work, named));
  const keepName = () => {
    const named = settled();
    if (named !== work) change(withName(named));
    setName({ id: null, text: "" });
  };
  const saveIt = () => {
    if (problems.length) return;
    const named = settled();
    const done = onSave((now) => roads.save(now, named, Date.now()), named.id);
    change({ ...withName(named), on: named.id }, done ? `${named.name} is saved. It’s in Just Drive with the others.` : "There’s no room left in this browser to keep it. It’s here until you close Sparetime.");
  };
  const asSaved = () => {
    const before = saved.find(({ id }) => id === work.id);
    change(roads.change(table, work, before), `${before.name} is as you saved it. Undo puts your changes back.`);
  };
  const letGo = () => {
    const before = { name: work.name, saved, table };
    const next = roads.clear(table, saved, work.id);
    onSave((now) => now.filter(({ id }) => id !== work.id), null);
    change(next);
    setGone(before);
    pick(null);
  };
  useEditKeys({ on: Boolean(work) && !beginning, onSave: saveIt, onUndo: () => go(roads.undo, "Undid"), onRedo: () => go(roads.redo, "Put back") });

  const undoGone = gone ? (
    <div role="status" className="flex items-center justify-between gap-3 border-y border-[var(--st-line)] py-3">
      <p className="text-[15px]">You let {inside(gone.name)} go.</p>
      <button type="button" onClick={() => { onSave(() => gone.saved, null); change(gone.table); }} className="st-hand st-button">Undo</button>
    </div>
  ) : null;

  if (!work || beginning) {
    return (
      <section ref={rootRef} aria-label="The Road Maker" className="mx-auto min-h-[calc(100dvh-11rem)] w-full max-w-[46rem] space-y-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={work ? () => setBeginning(false) : onBack} className="st-hand st-button">Back</button>
          <h2 className="text-[15px] font-semibold">{work ? "A new road" : "The Road Maker"}</h2>
        </div>
        {undoGone}
        {work ? null : (
          <>
            <p className="font-display text-[1.25rem] leading-tight">No roads of yours yet.</p>
            <p className="text-[15px] text-[var(--st-ink-soft)]">Make one from pieces, a bend here and a bridge there, until it comes back to where it started. Then drive it.</p>
          </>
        )}
        <Begin onBegin={begin} />
      </section>
    );
  }

  const shown = live ?? plan;
  const isNew = !saved.some(({ id }) => id === work.id);
  const kept = work.saved && settled() === work;
  const ready = problems.length === 0;
  const earlier = roads.earlierOf({ ...saved.find(({ id }) => id === work.id), plan });
  const full = roads.isFull(table, saved);
  const things = plan.pieces.flatMap((one) => one.things);
  const own = plan.pieces.filter(({ join }) => !join);
  const begins = endsOf(plan)[place].at;
  const here = table.tab === "things" && piece.things[thing] ? begins + piece.things[thing].at - 18 - Math.abs(piece.things[thing].out) * 0.8 : begins + 6;
  const around = ((Math.round(here) % way.length) + way.length) % way.length;
  const kinds = kindsOf(piece.side);
  const step = (by) => pick(plan.pieces[(place + by + plan.pieces.length) % plan.pieces.length].id);
  const tabs = {
    add: `${plan.pieces.length} ${plan.pieces.length === 1 ? "piece" : "pieces"}`, shape: Math.abs(piece.turn) < 0.5 && Math.abs(piece.climb) >= 0.5 ? climbText(piece.climb) : turnText(piece.turn), beside: kinds ? kinds[piece.kind] : SIDES[piece.side][0],
    laid: SURFACES[piece.laid].name, things: piece.things.length ? `${piece.things.length} here` : "Nothing here",
  };
  const panel = {
    add: { count: plan.pieces.length, onAdd: (what) => add(addAfter(plan, piece.id, what)) },
    shape: {
      piece, first: own[0]?.id === piece.id, last: own.at(-1)?.id === piece.id, only: own.length < 2, full: plan.pieces.length >= MOST_PIECES, onShape: shape, onRest: rest,
      onMove: (by) => put(movePiece(plan, piece.id, by)), onCopy: () => add(copyPiece(plan, piece.id)),
      onTakeOut: () => put(takeOut(plan, piece.id), { id: plan.pieces[place ? place - 1 : 1].id }),
    },
    beside: { piece, name: names[place], onShape: shape },
    laid: { piece, same: plan.pieces.every(({ laid }) => laid === piece.laid), onShape: shape, onAll: () => put({ ...plan, pieces: plan.pieces.map((one) => ({ ...one, laid: piece.laid })) }, { words: `It’s all ${SURFACES[piece.laid].name.toLowerCase()} now.` }) },
    things: {
      piece, all: things, picked: thing, onPick: (i) => { rest(); setThing(i); }, onRest: rest, onThings: (next, key) => shape({ things: next }, key && `${key}${thing}`),
      onPut: (kind) => { const next = putThing(plan, piece.id, kind); if (next !== plan) { put(next); setThing(piece.things.length); } },
    },
  };
  const words = `${work.name} from above, ${milesOf(plan)} round${ready ? "" : ", and not joined up yet"}. Piece ${place + 1} of ${plan.pieces.length}, ${inside(names[place])}, is picked.`;
  return (
    <section ref={rootRef} aria-label="The Road Maker" className="mx-auto min-h-[calc(100dvh-11rem)] w-full max-w-[46rem] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
        <h2 className="min-w-0 text-center text-[15px] font-semibold">The Road Maker</h2>
        <button type="button" disabled={!ready} onClick={() => onDrive(roadOf(settled()).id, begins, { piece: piece.id, thing, close, scroll: rootRef.current?.closest(".st-window-body")?.scrollTop ?? 0 })} className="st-hand st-button st-button-primary">Drive it</button>
      </div>
      <RoadMap
        plan={shown}
        chosen={piece.id}
        thing={table.tab === "things" ? thing : null}
        close={close}
        words={words}
        onPick={pick}
        onBend={(x, z, done) => {
          // Always from the road as it was when the ring was picked up, so it goes where you point and not on from there.
          const next = reshape(plan, piece.id, bendTo(plan, piece.id, x, z));
          setLive(done ? null : next);
          if (done) put(next);
        }}
      />
      <div className="flex items-center gap-2">
        <button type="button" aria-label="The piece before" onClick={() => step(-1)} className="st-hand st-button"><span aria-hidden="true">←</span></button>
        <p aria-live="polite" className="min-w-0 flex-1 text-center text-[15px]"><span className="font-semibold">{names[place]}.</span> <span className="tabular-nums">{place + 1} of {plan.pieces.length}</span></p>
        <button type="button" aria-label="The piece after" onClick={() => step(1)} className="st-hand st-button"><span aria-hidden="true">→</span></button>
        <button type="button" aria-pressed={close} onClick={() => setClose(!close)} className={`st-hand st-button ${close ? "st-on" : ""}`}>Closer</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={name.id === work.id ? name.text : work.name}
          maxLength={LONGEST_ROAD_NAME}
          autoComplete="off"
          aria-label="The road’s name"
          onChange={(event) => setName({ id: work.id, text: event.target.value })}
          onBlur={keepName}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="min-h-[2.75rem] min-w-0 flex-1 basis-full rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 font-display text-[1.125rem] sm:basis-[10rem]"
        />
        <button type="button" disabled={!work.past.length} onClick={() => go(roads.undo, "Undid")} className="st-hand st-button">Undo</button>
        <button type="button" disabled={!work.next.length} onClick={() => go(roads.redo, "Put back")} className="st-hand st-button">Redo</button>
        <button type="button" disabled={kept || !ready} onClick={saveIt} className="st-hand st-button">Save</button>
      </div>
      <div className="flex min-h-[2.75rem] flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div role="status" className="min-w-0 flex-1 basis-[16rem] text-[15px]">
          {ready ? <p>{milesOf(plan)} round, and it comes home.{crosses ? " It crosses itself, and you’d drive straight over." : ""}</p> : <p>{problems.map(({ text }) => text).join(" ")} You can drive it once that’s put right.</p>}
          <p className="text-[var(--st-ink-soft)]">{news || (kept ? "Saved." : isNew ? "Not saved yet. It’ll wait for you here." : "Changed since you saved it. Your changes will wait for you here.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {problems.some(({ id }) => id === "apart" || id === "askew") ? <button type="button" onClick={() => { const next = joinUp(plan); if (next === plan) setNews("There’s no way home from there. Try bending the last piece towards the start."); else put(next, { words: "Joined up. It’ll stay joined whatever you change." }); }} className="st-hand st-button">Join it up</button> : null}
          {problems.some(({ id }) => id === "climb") ? <button type="button" onClick={() => put(levelOut(plan), { words: "It ends as high as it began." })} className="st-hand st-button">Level it</button> : null}
          {kept || isNew ? null : <button type="button" onClick={asSaved} className="st-hand st-button">As you saved it</button>}
        </div>
      </div>
      {undoGone}
      <Tabs label="What to change" tabs={TABLE.map(([id, label]) => [id, label, tabs[id]])} value={table.tab} onChange={(tab) => { rest(); change({ ...table, on: work.id, tab }); }} wide="sm:grid-cols-5" />
      <div role="tabpanel" id="night-panel" aria-labelledby={`night-tab-${table.tab}`} className="space-y-4">
        {table.tab === "add" ? null : <Picture car={car} road={way.id} at={around} time={time} weather={weather} />}
        <RoadPanel tab={table.tab} {...panel[table.tab]} />
      </div>
      {earlier.length ? <Earlier name={work.name} versions={earlier} picture={(old) => <SmallMap plan={old} className="rounded-[var(--st-radius)]" />} onChoose={({ at, plan: old }) => { change(roads.change(table, work, { name: work.name, plan: old }), `${work.name} is how it was ${whenText(at)}. Undo puts it back.`); pick(null); }} /> : null}
      <div className="space-y-3 border-t border-[var(--st-line)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold">Your roads</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={full} onClick={() => setBeginning(true)} className="st-hand st-button">New road</button>
            <button type="button" disabled={full} onClick={() => begin(plan)} className="st-hand st-button">Copy this one</button>
            <button type="button" onClick={letGo} className="st-hand st-button">Let it go</button>
          </div>
        </div>
        <div role="group" aria-label="Your roads" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {works.map((one) => <MapButton key={one.id} plan={one.plan} name={one.name} lines={[`${milesOf(one.plan)}${one.saved ? "" : canDrive(one.plan) ? ". Not saved" : ". Not finished"}`]} pressed={one.id === work.id} onClick={() => { pick(null); change({ ...table, on: one.id }); }} />)}
        </div>
        {full ? <p className="text-[15px] text-[var(--st-ink-soft)]">That’s as many roads as there’s room for. Let one go to make another.</p> : null}
      </div>
    </section>
  );
}
