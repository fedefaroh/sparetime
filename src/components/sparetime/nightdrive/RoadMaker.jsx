import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Earlier, { whenText } from "@/components/sparetime/nightdrive/Earlier";
import Picture from "@/components/sparetime/nightdrive/Picture";
import RoadMap, { SmallMap } from "@/components/sparetime/nightdrive/RoadMap";
import RoadPanel from "@/components/sparetime/nightdrive/RoadPanel";
import Spread, { Turned } from "@/components/sparetime/nightdrive/Spread";
import Tabs from "@/components/sparetime/nightdrive/Tabs";
import { useEditKeys } from "@/components/sparetime/nightdrive/useEditKeys";
import { SURFACES } from "@/lib/night-drive-laid";
import {
  LONGEST_ROAD_NAME, MOST_PIECES, TEMPLATES, addAfter, bendTo, canDrive, copyOf, copyPiece, crossingsOf, endsOf, homeward, joinUp, levelOut, movePiece, namesOf, problemsOf, putThing, reshape, roadOf, takeOut,
} from "@/lib/night-drive-maker";
import { ROADS } from "@/lib/night-drive-roads";
import { TABLE, roadNameFor, roads, stepOf, tidyRoadName } from "@/lib/night-drive-table";

const inside = (name) => name.replace(/^The /, "the ");
const milesOf = (plan) => `${(homeward(plan).long / 1609.3).toFixed(1)} miles`;
const lastOwn = ({ pieces }) => (pieces.findLast(({ join }) => !join) ?? pieces.at(-1)).id;

// Where a new road can begin: from nothing, from one that's half made, or a copy of one in the valley.
const startsOf = () => [
  ...TEMPLATES.map(({ id, name, about, plan }) => ({ id, name, about, plan: plan(), called: null })),
  ...ROADS.map(({ id, name }) => ({ id: `copy-${id}`, name: `A copy of ${inside(name)}`, about: "The road itself stays as it is, whatever you do to yours.", plan: copyOf(id), called: `My ${name.replace(/^The /, "")}` })),
];

/** Roads by name, one of them chosen: [{ id, name, more }]. The big map shows it. */
function RoadList({ label, roads: list, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="st-night-list">
      {list.map(({ id, name, more }) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} className="st-hand"><span className="min-w-0">{name}</span><span className="text-sm tabular-nums">{more}</span></button>)}
    </div>
  );
}

/**
 * The Road Maker in Just Drive: a drawing table, with the road on it from above, how it looks from the car pinned to it,
 * and a sheet beside it for what you can do. The sheet turns to your other roads, and to where a new one can begin. `saved` is what's saved and `table`
 * what you're working on, which waits for you but can't be chosen in Just Drive until it's saved. `back` is how you
 * left it when you went for a drive, { piece, thing, close, scroll }, or null. `car` is what the pictures show.
 */
export default function RoadMaker({ saved, table, back = null, car, time, weather, onTable: keep, onSave, onBack, onDrive }) {
  const sheetRef = useRef(null);
  const [picked, setPicked] = useState(back?.piece ?? null); // which piece, by its id
  const [thing, setThing] = useState(back?.thing ?? null); // which of the things beside it
  const [close, setClose] = useState(back?.close ?? false);
  const [news, setNews] = useState("");
  const [gone, setGone] = useState(null); // { name, saved, table } from before a road was let go
  const [name, setName] = useState({ id: null, text: "" }); // while it's being typed
  const [live, setLive] = useState(null); // the road while its ring is being dragged
  const [leaf, setLeaf] = useState(null); // what the sheet is turned to: "roads", "new" or null for the road itself
  const [from, setFrom] = useState("loop"); // where a new road would begin
  const stroke = useRef(null); // what's being slid, so it's one change
  const starts = useMemo(startsOf, []);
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
    if (sheetRef.current && back) sheetRef.current.scrollTop = back.scroll;
  }, [back]);
  // A sheet that's just been turned begins at its top, with the way back first.
  const turned = useRef(leaf);
  useEffect(() => {
    if (turned.current === leaf) return;
    turned.current = leaf;
    sheetRef.current.scrollTop = 0;
    sheetRef.current.querySelector(".st-night-turned")?.focus({ preventScroll: true });
  }, [leaf]);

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
  const begin = (plan, called = null) => {
    const next = roads.start(table, saved, plan, called);
    if (next === table) return;
    change({ ...next, tab: plan.pieces.length > 1 ? table.tab : "add" });
    pick(plan.pieces.length > 1 ? plan.pieces[0].id : null);
    setClose(false);
    setLeaf(null);
    if (sheetRef.current) sheetRef.current.scrollTop = 0;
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
  useEditKeys({ on: Boolean(work) && leaf !== "new", onSave: saveIt, onUndo: () => go(roads.undo, "Undid"), onRedo: () => go(roads.redo, "Put back") });

  const undoGone = gone ? (
    <div role="status" className="flex items-center justify-between gap-3 border-y border-[var(--st-line)] py-3">
      <p className="text-[15px]">You let {inside(gone.name)} go.</p>
      <button type="button" onClick={() => { onSave(() => gone.saved, null); change(gone.table); }} className="st-hand st-button">Undo</button>
    </div>
  ) : null;

  // Escape turns the sheet back first. After that it closes the window, as it does everywhere.
  const onKeyDown = (event) => {
    if (event.key !== "Escape" || !work || !leaf || event.defaultPrevented) return;
    event.preventDefault();
    setLeaf(leaf === "new" ? "roads" : null);
  };
  /** How a road looks from the car, `at` metres round. */
  const photo = (road, at) => <Picture still car={car} road={road.id} at={((Math.round(at) % road.length) + road.length) % road.length} time={time} weather={weather} className="st-night-pinned-in" />;

  if (!work || leaf === "new") {
    const one = starts.find(({ id }) => id === from);
    const listed = starts.map(({ id, name: called, plan: made }) => ({ id, name: called, more: milesOf(made) }));
    return (
      <Spread
        label="The Road Maker"
        sheetRef={sheetRef}
        onKeyDown={onKeyDown}
        view={<div className="st-night-desk"><RoadMap plan={one.plan} words={`${one.name} from above, ${milesOf(one.plan)}.`} photo={photo(roadOf(one), homeward(one.plan).long * 0.3)} /></div>}
        foot={(
          <>
            <button type="button" onClick={work ? () => setLeaf("roads") : onBack} className="st-hand st-button">Back</button>
            <button type="button" onClick={() => begin(one.plan, one.called)} className="st-hand st-button st-button-primary st-night-go">Begin</button>
          </>
        )}
      >
        {undoGone}
        {work ? <Turned onClick={() => setLeaf("roads")}>Your roads</Turned> : null}
        <h2 className="font-display text-[1.375rem] leading-tight">A new road</h2>
        <p aria-live="polite" className="mt-1 min-h-[2.75rem] text-[15px] leading-snug">{one.about}</p>
        <h3 className="mb-1 mt-2 text-[15px] font-semibold">Begin with</h3>
        <RoadList label="Begin with" roads={listed.slice(0, TEMPLATES.length)} value={from} onChange={setFrom} />
        <h3 className="mb-1 mt-4 text-[15px] font-semibold">Or a road you know</h3>
        <RoadList label="Or a road you know" roads={listed.slice(TEMPLATES.length)} value={from} onChange={setFrom} />
      </Spread>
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
  const step = (by) => pick(plan.pieces[(place + by + plan.pieces.length) % plan.pieces.length].id);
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
  const map = (
    <div className="st-night-desk">
      <RoadMap
        plan={shown}
        chosen={piece.id}
        thing={table.tab === "things" ? thing : null}
        close={close}
        words={words}
        photo={photo(way, here)}
        onPick={pick}
        onBend={(x, z, done) => {
          // Always from the road as it was when the ring was picked up, so it goes where you point and not on from there.
          const next = reshape(plan, piece.id, bendTo(plan, piece.id, x, z));
          setLive(done ? null : next);
          if (done) put(next);
        }}
      />
    </div>
  );
  const foot = (
    <>
      <button type="button" onClick={onBack} className="st-hand st-button">Back</button>
      <button type="button" disabled={!work.past.length} onClick={() => go(roads.undo, "Undid")} className="st-hand st-button">Undo</button>
      <button type="button" disabled={!work.next.length} onClick={() => go(roads.redo, "Put back")} className="st-hand st-button">Redo</button>
      <button type="button" disabled={!ready} onClick={() => onDrive(roadOf(settled()).id, begins, { piece: piece.id, thing, close, scroll: sheetRef.current?.scrollTop ?? 0 })} className="st-hand st-button st-button-primary st-night-go">Drive it</button>
    </>
  );
  if (leaf === "roads") return (
    <Spread label="The Road Maker" sheetRef={sheetRef} onKeyDown={onKeyDown} view={map} foot={foot}>
      <Turned onClick={() => setLeaf(null)}>{work.name}</Turned>
      <h2 className="font-display text-[1.375rem] leading-tight">Your roads</h2>
      {undoGone}
      <div className="mt-2 space-y-3">
        <RoadList
          label="Your roads"
          roads={works.map((one) => ({ id: one.id, name: one.name, more: one.saved ? milesOf(one.plan) : canDrive(one.plan) ? "Not saved" : "Not finished" }))}
          value={work.id}
          onChange={(id) => { pick(null); change({ ...table, on: id }); }}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={full} onClick={() => setLeaf("new")} className="st-hand st-button">New road</button>
          <button type="button" disabled={full} onClick={() => begin(plan)} className="st-hand st-button">Copy this one</button>
          <button type="button" onClick={letGo} className="st-hand st-button">Let it go</button>
        </div>
        {full ? <p className="text-[15px] text-[var(--st-ink-soft)]">That’s as many roads as there’s room for. Let one go to make another.</p> : null}
        {earlier.length ? <Earlier name={work.name} versions={earlier} picture={(old) => <SmallMap plan={old} className="rounded-[var(--st-radius)]" />} onChoose={({ at, plan: old }) => { change(roads.change(table, work, { name: work.name, plan: old }), `${work.name} is how it was ${whenText(at)}. Undo puts it back.`); pick(null); setLeaf(null); }} /> : null}
      </div>
    </Spread>
  );
  return (
    <Spread label="The Road Maker" sheetRef={sheetRef} onKeyDown={onKeyDown} view={map} foot={foot}>
      <Turned onClick={() => setLeaf("roads")}>Your roads</Turned>
      <div className="space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={name.id === work.id ? name.text : work.name}
            maxLength={LONGEST_ROAD_NAME}
            autoComplete="off"
            aria-label="The road’s name"
            onChange={(event) => setName({ id: work.id, text: event.target.value })}
            onBlur={keepName}
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            className="min-h-[2.75rem] min-w-0 flex-1 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 font-display text-[1.125rem]"
          />
          <button type="button" disabled={kept || !ready} onClick={saveIt} className="st-hand st-button">Save</button>
        </div>
        <div role="status" className="text-[15px] leading-snug">
          {ready ? <p>{milesOf(plan)} round, and it comes home.{crosses ? " It crosses itself, and you’d drive straight over." : ""}</p> : <p>{problems.map(({ text }) => text).join(" ")} You can drive it once that’s put right.</p>}
          <p className="text-[var(--st-ink-soft)]">{news || (kept ? "Saved." : isNew ? "Not saved yet. It’ll wait for you here." : "Changed since you saved it. Your changes will wait for you here.")}</p>
        </div>
        {ready && (kept || isNew) ? null : (
          <div className="flex flex-wrap gap-2">
            {problems.some(({ id }) => id === "apart" || id === "askew") ? <button type="button" onClick={() => { const next = joinUp(plan); if (next === plan) setNews("There’s no way home from there. Try bending the last piece towards the start."); else put(next, { words: "Joined up. It’ll stay joined whatever you change." }); }} className="st-hand st-button">Join it up</button> : null}
            {problems.some(({ id }) => id === "climb") ? <button type="button" onClick={() => put(levelOut(plan), { words: "It ends as high as it began." })} className="st-hand st-button">Level it</button> : null}
            {kept || isNew ? null : <button type="button" onClick={asSaved} className="st-hand st-button">As you saved it</button>}
          </div>
        )}
        <div className="flex items-center gap-2 border-t border-[var(--st-line)] pt-3">
          <button type="button" aria-label="The piece before" onClick={() => step(-1)} className="st-hand st-button"><span aria-hidden="true">←</span></button>
          <p aria-live="polite" className="min-w-0 flex-1 text-center text-[15px] leading-tight"><span className="block font-semibold">{names[place]}</span> <span className="text-sm tabular-nums">{place + 1} of {plan.pieces.length}</span></p>
          <button type="button" aria-label="The piece after" onClick={() => step(1)} className="st-hand st-button"><span aria-hidden="true">→</span></button>
          <button type="button" aria-pressed={close} onClick={() => setClose(!close)} className={`st-hand st-button ${close ? "st-on" : ""}`}>Closer</button>
        </div>
        <Tabs label="What to change" tabs={TABLE} value={table.tab} onChange={(tab) => { rest(); change({ ...table, on: work.id, tab }); }} />
        <div role="tabpanel" id="night-panel" aria-labelledby={`night-tab-${table.tab}`} className="space-y-3">
          <RoadPanel tab={table.tab} {...panel[table.tab]} />
        </div>
      </div>
    </Spread>
  );
}
