import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Boards, Shelf, Turned } from "@/components/sparetime/nightdrive/Boards";
import Earlier, { whenText } from "@/components/sparetime/nightdrive/Earlier";
import Picture from "@/components/sparetime/nightdrive/Picture";
import RoadMap, { SmallMap } from "@/components/sparetime/nightdrive/RoadMap";
import RoadPanel from "@/components/sparetime/nightdrive/RoadPanel";
import Room from "@/components/sparetime/room/Room";
import { useLettering } from "@/hooks/useLettering";
import { useEditKeys } from "@/components/sparetime/nightdrive/useEditKeys";
import { createBoard } from "@/lib/night-drive-board";
import { SURFACES } from "@/lib/night-drive-laid";
import {
  LONGEST_ROAD_NAME, MOST_PIECES, TEMPLATES, addAfter, bendTo, canDrive, copyOf, copyPiece, crossingsOf, endsOf, homeward, joinUp, levelOut, movePiece, namesOf, problemsOf, putThing, reshape, roadOf, takeOut,
} from "@/lib/night-drive-maker";
import { planMaker } from "@/lib/night-drive-room";
import { ROADS } from "@/lib/night-drive-roads";
import { TABLE, roadNameFor, roads, stepOf, tidyRoadName } from "@/lib/night-drive-table";

// The tools in the tray, by the tab each has always been saved as, and what to call them where there's little room.
const TOOLS = TABLE.map(([id, label]) => [id, label, label.split(" ")[0]]);
const TOOL_IDS = TOOLS.map(([id]) => id);
const boardOf = (w, h) => planMaker(w, h, TOOL_IDS);
const Bent = ({ over = false }) => <svg className="st-night-bent" viewBox="0 0 12 10" aria-hidden="true" shapeRendering="crispEdges" style={over ? { transform: "scaleX(-1)" } : undefined}><path fill="currentColor" d="M3 0h2v2H3zM1 2h2v2H1zM3 4h2v2H3zM3 2h6v2H3zM9 4h2v4H9zM4 8h5v2H4z" /></svg>;
const inside = (name) => name.replace(/^The /, "the ");
const milesOf = (plan) => `${(homeward(plan).long / 1609.3).toFixed(1)} miles`;
const lastOwn = ({ pieces }) => (pieces.findLast(({ join }) => !join) ?? pieces.at(-1)).id;

// Where a new road can begin: from nothing, from one that's half made, or a copy of one in the valley.
const startsOf = () => [
  ...TEMPLATES.map(({ id, name, about, plan }) => ({ id, name, about, plan: plan(), called: null })),
  ...ROADS.filter(({ endless }) => !endless).map(({ id, name }) => ({ id: `copy-${id}`, name: `A copy of ${inside(name)}`, about: "The road itself stays as it is, whatever you do to yours.", plan: copyOf(id), called: `My ${name.replace(/^The /, "")}` })),
];

/** The road's name, cut in the board's rail, to press and change. A long one takes a narrower cut of the same letters. */
function RailName(props) {
  const ref = useRef(null);
  const lettering = useLettering();
  const { value } = props;
  useLayoutEffect(() => {
    const element = ref.current;
    const fit = () => {
      element.style.fontSize = "";
      for (let width = 100; width >= 62; width -= 4) {
        element.style.fontStretch = `${width}%`;
        if (element.scrollWidth <= element.clientWidth) return;
      }
      element.style.fontSize = "16px"; // the least a phone won't zoom in on
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [value, lettering]);
  return <input ref={ref} type="text" autoComplete="off" aria-label="The road’s name" className="st-night-name" {...props} />;
}

/** Roads by name, one of them chosen: [{ id, name, more }]. The big map shows it. */
function RoadList({ label, roads: list, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="st-night-list">
      {list.map(({ id, name, more }) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} className="st-hand"><span className="min-w-0">{name}</span><span className="tabular-nums">{more}</span></button>)}
    </div>
  );
}

/**
 * The Road Maker in Just Drive: a drawing board, with the road on it from above and how it looks from the car pinned to it,
 * a tray of tools, and the drawer of the one that's out. The drawer turns to your other roads, and to where a new one can begin. `saved` is what's saved and `table`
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
  const wasAt = useRef(back?.scroll ?? 0);
  const boards = useCallback((element) => {
    sheetRef.current = element;
    if (element) element.scrollTop = wasAt.current;
    wasAt.current = 0;
  }, []);
  // A sheet that's just been turned begins at its top, with the way back first.
  const turned = useRef(leaf);
  useEffect(() => {
    if (turned.current === leaf) return;
    turned.current = leaf;
    if (!sheetRef.current) return;
    sheetRef.current.scrollTop = 0;
    if (!document.activeElement?.closest(".st-room-stage button")) sheetRef.current.querySelector(".st-night-turned, .st-night-list button, .st-night-piece button")?.focus({ preventScroll: true });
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
    <div role="status" className="st-night-left">
      <p>You let {inside(gone.name)} go.</p>
      <button type="button" onClick={() => { onSave(() => gone.saved, null); change(gone.table); }} className="st-hand st-button">Undo</button>
    </div>
  ) : null;

  /** How a road looks from the car, `at` metres round. */
  const photo = (road, at) => <Picture still car={car} road={road.id} at={((Math.round(at) % road.length) + road.length) % road.length} time={time} weather={weather} className="st-night-pinned-in" />;

  // The room, whatever the drawer's turned to. `map` is what RoadMap takes, `rail` the road's name, and `keys` the four under the drawer.
  const room = ({ map, rail, says, go: { label, disabled = false, onClick }, save = null, step = null, content }) => (
    <Room programId="night-drive" title="Night Drive" heading="Road Maker" goesTo="Just Drive" hour="lamp" planOf={boardOf} draw={createBoard} says={says} onStep={() => step} onClose={onBack}>
      {({ plan: laid, place: at }) => (
        <>
          <div style={at({ x: laid.rail.x + 6, y: laid.rail.y, w: laid.rail.key.x - laid.rail.x - 10, h: 25 })}>{rail}</div>
          <div style={at(laid.rail.key)}><button type="button" disabled={!work} aria-pressed={leaf === "roads"} onClick={() => setLeaf(leaf ? null : "roads")} className="st-hand st-button st-night-key">{laid.tight ? "Roads" : "Your roads"}</button></div>
          <div style={at(laid.map)}><RoadMap {...map} scale={laid.scale} print={[laid.photo.w, laid.photo.h]} /></div>
          <Shelf
            label="What to change"
            role="tablist"
            slots={laid.tools}
            names={TOOLS.map(([id, long, short]) => [id, short, { role: "tab", "aria-label": long, "aria-selected": !leaf && Boolean(work) && table.tab === id, "aria-controls": "night-panel", disabled: !work }])}
            plan={laid}
            place={at}
            onPick={(tab) => { rest(); setLeaf(null); change({ ...table, on: work.id, tab }); if (sheetRef.current) sheetRef.current.scrollTop = 0; }}
          />
          <Boards ref={boards} style={at(laid.pane)} role={leaf || !work ? undefined : "tabpanel"} aria-labelledby={leaf || !work ? undefined : `night-${table.tab}`}>{content}</Boards>
          <div style={at(laid.keys.undo)}><button type="button" aria-label="Undo" disabled={!save || !work.past.length} onClick={() => go(roads.undo, "Undid")} className="st-hand st-button st-night-key"><Bent /></button></div>
          <div style={at(laid.keys.redo)}><button type="button" aria-label="Redo" disabled={!save || !work.next.length} onClick={() => go(roads.redo, "Put back")} className="st-hand st-button st-night-key"><Bent over /></button></div>
          <div style={at(laid.keys.save)}><button type="button" disabled={!save || save.done || save.disabled} onClick={saveIt} className="st-hand st-button st-night-key">{save?.done ? "Saved" : "Save"}</button></div>
          <div style={at(laid.keys.go)}><button type="button" disabled={disabled} onClick={onClick} className="st-hand st-button st-night-key">{label}</button></div>
        </>
      )}
    </Room>
  );

  if (!work || leaf === "new") {
    const one = starts.find(({ id }) => id === from);
    const listed = starts.map(({ id, name: called, plan: made }) => ({ id, name: called, more: milesOf(made) }));
    return room({
      map: { plan: one.plan, words: `${one.name} from above, ${milesOf(one.plan)}.`, photo: photo(roadOf(one), homeward(one.plan).long * 0.3) },
      rail: <p className="st-night-name"><span className="st-cut">A new road</span></p>,
      says: milesOf(one.plan),
      go: { label: "Begin", onClick: () => begin(one.plan, one.called) },
      step: work ? () => setLeaf("roads") : null,
      content: (
        <>
          {undoGone}
          {work ? <Turned onClick={() => setLeaf("roads")}>Your roads</Turned> : <h2>A new road</h2>}
          <p aria-live="polite">{one.about}</p>
          <div><h3>Begin with</h3><RoadList label="Begin with" roads={listed.slice(0, TEMPLATES.length)} value={from} onChange={setFrom} /></div>
          <div><h3>Or a road you know</h3><RoadList label="Or a road you know" roads={listed.slice(TEMPLATES.length)} value={from} onChange={setFrom} /></div>
        </>
      ),
    });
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
  const map = {
    plan: shown,
    chosen: piece.id,
    thing: table.tab === "things" ? thing : null,
    close,
    words,
    photo: photo(way, here),
    onPick: (id) => { pick(id); setLeaf(null); },
    onBend: (x, z, done) => {
      // Always from the road as it was when the ring was picked up, so it goes where you point and not on from there.
      const next = reshape(plan, piece.id, bendTo(plan, piece.id, x, z));
      setLive(done ? null : next);
      if (done) put(next);
    },
  };
  const rail = (
    <RailName
      value={name.id === work.id ? name.text : work.name}
      maxLength={LONGEST_ROAD_NAME}
      onChange={(event) => setName({ id: work.id, text: event.target.value })}
      onBlur={keepName}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
    />
  );
  const how = !ready ? "It isn’t joined up yet" : `${milesOf(plan)} round. ${kept ? "Saved" : isNew ? "Not saved yet" : "Changed since you saved it"}`;
  const bench = {
    map,
    rail,
    says: how,
    save: { done: kept, disabled: !ready },
    go: { label: "Drive", disabled: !ready, onClick: () => onDrive(roadOf(settled()).id, begins, { piece: piece.id, thing, close, scroll: sheetRef.current?.scrollTop ?? 0 }) },
  };
  if (leaf === "roads") return room({
    ...bench,
    step: () => setLeaf(null),
    content: (
      <>
        <Turned onClick={() => setLeaf(null)}>{work.name}</Turned>
        {undoGone}
        <RoadList
          label="Your roads"
          roads={works.map((one) => ({ id: one.id, name: one.name, more: one.saved ? milesOf(one.plan) : canDrive(one.plan) ? "Not saved" : "Not finished" }))}
          value={work.id}
          onChange={(id) => { pick(null); change({ ...table, on: id }); }}
        />
        <div className="st-night-grid">
          <button type="button" disabled={full} onClick={() => setLeaf("new")} className="st-hand st-button">New road</button>
          <button type="button" disabled={full} onClick={() => begin(plan)} className="st-hand st-button">Copy this one</button>
          <button type="button" onClick={letGo} className="st-hand st-button">Let it go</button>
        </div>
        {full ? <p>That’s as many roads as there’s room for. Let one go to make another.</p> : null}
        {earlier.length ? <Earlier name={work.name} versions={earlier} picture={(old) => <SmallMap plan={old} className="" />} onChoose={({ at, plan: old }) => { change(roads.change(table, work, { name: work.name, plan: old }), `${work.name} is how it was ${whenText(at)}. Undo puts it back.`); pick(null); setLeaf(null); }} /> : null}
      </>
    ),
  });
  return room({
    ...bench,
    content: (
      <>
        <div className="st-night-piece">
          <button type="button" aria-label="The piece before" onClick={() => step(-1)} className="st-hand"><i className="st-mark-back" aria-hidden="true" /></button>
          <p aria-live="polite"><b>{names[place]}</b> <span className="tabular-nums">{place + 1} of {plan.pieces.length}</span></p>
          <button type="button" aria-label="The piece after" onClick={() => step(1)} className="st-hand"><i className="st-mark-back" aria-hidden="true" /></button>
        </div>
        {undoGone}
        <div role="status" className="st-night-news">
          {ready ? (crosses ? <p>It crosses itself, and you’d drive straight over.</p> : null) : <p>{problems.map(({ text }) => text).join(" ")} You can drive it once that’s put right.</p>}
          {news ? <p>{news}</p> : null}
        </div>
        {ready ? null : (
          <div className="st-night-grid">
            {problems.some(({ id }) => id === "apart" || id === "askew") ? <button type="button" onClick={() => { const next = joinUp(plan); if (next === plan) setNews("There’s no way home from there. Try bending the last piece towards the start."); else put(next, { words: "Joined up. It’ll stay joined whatever you change." }); }} className="st-hand st-button">Join it up</button> : null}
            {problems.some(({ id }) => id === "climb") ? <button type="button" onClick={() => put(levelOut(plan), { words: "It ends as high as it began." })} className="st-hand st-button">Level it</button> : null}
          </div>
        )}
        <RoadPanel key={table.tab} tab={table.tab} {...panel[table.tab]} />
        <div className="st-night-grid st-night-more">
          <button type="button" aria-pressed={close} onClick={() => setClose(!close)} className={`st-hand st-button ${close ? "st-on" : ""}`}>Closer</button>
          {kept || isNew ? null : <button type="button" onClick={asSaved} className="st-hand st-button">As you saved it</button>}
        </div>
      </>
    ),
  });
}
