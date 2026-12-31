import AgeDoor from "@/components/auth/AgeDoor";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Blocks from "@/components/sparetime/bulletin/Blocks";
import Board, { News } from "@/components/sparetime/bulletin/Board";
import Compose from "@/components/sparetime/bulletin/Compose";
import Connections from "@/components/sparetime/bulletin/Connections";
import Desk from "@/components/sparetime/bulletin/Desk";
import Found from "@/components/sparetime/bulletin/Found";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import Join from "@/components/sparetime/bulletin/Join";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import Line from "@/components/sparetime/bulletin/Line";
import People from "@/components/sparetime/bulletin/People";
import PinPage from "@/components/sparetime/bulletin/PinPage";
import Pocket from "@/components/sparetime/bulletin/Pocket";
import Profile from "@/components/sparetime/bulletin/Profile";
import { HouseRules, Privacy } from "@/components/sparetime/bulletin/Rules";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import ClockDock from "@/components/sparetime/ClockDock";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useBulletin } from "@/hooks/useBulletin";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMinute } from "@/hooks/useMinute";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { useAuth } from "@/lib/AuthContext";
import { accountState } from "@/lib/account";
import { FOR_GOOD, dayOf } from "@/lib/bulletin";
import { keepDraft, readDraft } from "@/lib/bulletin-draft";
import { RESIDENTS, isOn } from "@/lib/bulletin-residents";
import { FIRST_PICTURE } from "@/lib/bulletin-pictures";
import { drawCork, drawGreen, planGreen, planNear } from "@/lib/bulletin-green";
import { dayPart } from "@/lib/day-part";
import { pauseRadio, playRadio, selectStation } from "@/lib/playback";
import { sheetOf } from "@/lib/sheet";

const VIEWS = ["people", "following", "pocket", "rules", "privacy", "blocks", "desk"];
const WORDS = ["rules", "privacy", "blocks", "desk"]; // these are only words on a sheet; everywhere else is a place
const text = (value) => (typeof value === "string" || typeof value === "number" ? String(value) : null);
/** The place an address asks for. The board when it asks for nothing. */
function placeOf(search) {
  const who = text(search.who);
  const list = ["following", "followers"].includes(search.list) ? search.list : null;
  if (search.write) return { at: "write" };
  if (text(search.pin)) return { at: "pin", id: text(search.pin) };
  if (text(search.find)) return { at: "find", words: text(search.find), section: ["people", "pins"].includes(search.in) ? search.in : null, oldest: search.order === "oldest" };
  if (who) return list ? { at: "list", who, list } : { at: "page", who };
  return { at: VIEWS.includes(search.view) ? search.view : "board" };
}

/**
 * Bulletin: the village noticeboard, out on the green (bulletin-green.js), with people around it. Every pin is a paper on the
 * cork; pressing one opens it. The top rail says whose pins are up, and the shelf holds everything else. It opens straight onto the board: signed in,
 * the one shared online; without an account, one kept in this browser. The residents are on
 * both. Where the reader is lives in this history entry's search, so a refresh lands on it.
 */
export default function BulletinProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const place = placeOf(useSearch({ strict: false }));
  const auth = useAuth();
  const state = accountState(auth);
  const bulletin = useBulletin(state === "guest" || state === "signed-in");
  const { alone, me, visit, follows, pocket, blocks, putInPocket, block, report, settle, pause, setMe, write, save, keep, remove, follow, answer, removeAnswer } = bulletin;
  const now = useMinute()?.getTime() ?? Date.now();
  const bodyRef = useRef(null);
  const [trail, setTrail] = useState([]); // the places behind this one, and how far down each was
  const returnTo = useRef(0);
  const openFrom = useOpenFrom("bulletin");
  const deep = useRef(false), stepBack = useRef(null); // whether the way back goes somewhere in here first
  const [changing, setChanging] = useState(false); // their page is on the workbench
  const [cork, setCork] = useState(null); // { part, image }
  const profile = me.data;
  const spot = JSON.stringify(place.at === "find" ? { at: "find", words: place.words } : place); // choosing a section isn't going anywhere

  // Going on starts at the top; going back finds the same spot.
  useEffect(() => {
    const top = returnTo.current;
    returnTo.current = 0;
    requestAnimationFrame(() => {
      if (bodyRef.current) bodyRef.current.scrollTop = top;
    });
  }, [spot]);

  const travel = (search) => navigate({ to: "/program/$programId", params: { programId: "bulletin" }, search, replace: true, state: true });
  const searchOf = ({ at, who, list, id, words, section, oldest }) => (VIEWS.includes(at) ? { view: at } : { board: {}, write: { write: 1 }, page: { who }, list: { who, list }, pin: { pin: id }, find: { find: words, ...(section ? { in: section } : {}), ...(oldest ? { order: "oldest" } : {}) } }[at]);
  /** To one of the main places, leaving nothing behind. */
  const turn = (next) => {
    setTrail([]);
    travel(searchOf(next));
  };
  /** Further in, with a way back. */
  const go = (next) => {
    if (JSON.stringify(next) === spot) return;
    if (next.at === "find" && place.at === "find") return travel(searchOf(next)); // one search after another is one place
    setTrail((behind) => [...behind, { place, top: bodyRef.current?.scrollTop ?? 0 }].slice(-30));
    travel(searchOf(next));
  };
  const back = () => {
    const last = trail.at(-1);
    returnTo.current = last?.top ?? 0;
    setTrail(trail.slice(0, -1));
    travel(searchOf(last?.place ?? { at: "board" }));
  };

  /** Does what was typed on the line, and says so. */
  const onLine = async ({ act, handle, words, station, text: first }) => {
    if (act === "go") return void go({ at: "page", who: handle });
    if (act === "me") return void turn({ at: "page", who: profile.handle });
    if (act === "find") return void go({ at: "find", words });
    if (act === "pocket") return void go({ at: "pocket" });
    if (act === "tune") {
      selectStation(station.id);
      playRadio();
      return `${station.name} is on.`;
    }
    if (act === "stop") {
      pauseRadio();
      return "Radio is off.";
    }
    if (act === "new") {
      if (first) keepDraft({ ...readDraft(), text: first });
      return void turn({ at: "write" });
    }
    if (act === "follow" || act === "unfollow") {
      const { problem } = await follow(handle, act === "follow").catch(() => ({ problem: "That didn’t go through. Try again in a moment." }));
      return problem ?? (act === "follow" ? `You’re through to @${handle}.` : `The cord to @${handle} is out.`);
    }
    return void turn({ at: act });
  };

  const hour = dayPart(new Date(now));
  useEffect(() => setCork(sheetOf(drawCork(hour))), [hour]);
  const onStep = useCallback(() => (deep.current ? () => stepBack.current() : null), []);

  let inside, rail = null, keys = null, line = null;
  const onSheet = (body, of = "notice") => <Leaf of={of} className="st-big-leaf">{body}</Leaf>;
  if (state === "error") inside = onSheet(<Trouble onRetry={() => auth.refresh().catch(() => {})} />);
  else if (me.isError) inside = onSheet(<Trouble busy={me.isFetching} onRetry={() => me.refetch()} />);
  else if (visit.isError) inside = onSheet(<Trouble busy={visit.isFetching} onRetry={() => visit.refetch()} />);
  else if (me.isSuccess && !profile) inside = onSheet(alone ? <Join onJoined={setMe} /> : <AgeDoor lead="One thing before you join." className=""><Join onJoined={setMe} /></AgeDoor>);
  else if (!profile || !visit.data) inside = () => <Strip role="status">One moment…</Strip>;
  else {
    const { lastVisit, joinedAt, pausedUntil, owner } = visit.data;
    const care = { alone, owner, onReport: report, onBlock: block, onSettle: settle };
    const onPage = place.at === "page" && place.who === profile.handle;
    const onPerson = (handle) => go({ at: "page", who: handle });
    const pins = { care, pocket, onPocket: putInPocket, onPerson, onOpen: (id) => go({ at: "pin", id }), onDelete: remove, onKeep: keep };
    const places = {
      board: (plan) => <Board key={place.at} joinedAt={joinedAt} following={place.at === "following"} lastVisit={lastVisit} now={now} settled={profile.picture !== FIRST_PICTURE || Boolean(profile.about) || profile.wallpaper !== "none"} followsAny={follows.size > 0} onPage={() => turn({ at: "page", who: profile.handle })} onWrite={() => turn({ at: "write" })} onPeople={() => turn({ at: "people" })} onOpen={pins.onOpen} again={!plan.wide}>{notices}</Board>,
      people: () => <People joinedAt={joinedAt} alone={alone} follows={follows} onPerson={onPerson} onFollow={follow} />,
      write: () => <Compose profile={profile} now={now} alone={alone} onWrite={write} onCancel={() => turn({ at: "board" })} onPosted={() => turn({ at: "board" })} />,
      page: () => <Profile key={place.who} joinedAt={joinedAt} handle={place.who} now={now} alone={alone} follows={follows} onFollow={follow} onList={(list) => go({ at: "list", who: place.who, list })} onChanging={setChanging} onSave={save} onSaved={(next) => next.handle !== place.who && turn({ at: "page", who: next.handle })} {...pins} />,
      list: () => <Connections joinedAt={joinedAt} handle={place.who} list={place.list} me={profile} follows={follows} onPerson={onPerson} onFollow={follow} onList={(list) => travel(searchOf({ ...place, list }))} />,
      pin: () => <PinPage key={place.id} joinedAt={joinedAt} id={place.id} now={now} onPerson={onPerson} onAnswer={answer} onRemoveAnswer={removeAnswer} onDelete={async (id) => { await remove(id); back(); }} onKeep={keep} pocket={pocket} onPocket={putInPocket} care={care} />,
      find: () => <Found joinedAt={joinedAt} words={place.words} section={place.section} oldest={place.oldest} now={now} me={profile} follows={follows} onFollow={follow} onSection={(section) => travel(searchOf({ ...place, section }))} onOldest={(oldest) => travel(searchOf({ ...place, section: "pins", oldest }))} {...pins} />,
      rules: () => <HouseRules />,
      privacy: () => <Privacy />,
      blocks: () => <Blocks handles={blocks} onBlock={block} />,
      ...(owner ? { desk: () => <Desk now={now} onSettle={settle} onPause={pause} /> } : {}),
      pocket: () => <Pocket joinedAt={joinedAt} now={now} {...pins} />,
    };
    const notices = (
      <Leaf as="footer" of="notices" paper="typed" hold="staples" className="st-small-print">
        {alone ? <p>You’re here without an account, so what you pin up stays on this device and only you can see it.</p> : null}
        <ul>
          {[["rules", "House rules"], ["privacy", "What Bulletin keeps"], ["blocks", "Blocked and hidden"]].map(([at, label]) => <li key={at}><button type="button" onClick={() => go({ at })} className="st-hand">{label}</button></li>)}
        </ul>
      </Leaf>
    );
    const onBoard = place.at === "board" || place.at === "following";
    inside = (plan) => (
      <>
        {pausedUntil ? <Strip role="status">{pausedUntil === FOR_GOOD ? "Your account can read Bulletin, but it can no longer write here." : `Your account is paused until ${dayOf(pausedUntil, now, true)}. You can still read.`}</Strip> : null}
        {onBoard || !places[place.at] ? places.board(plan) : WORDS.includes(place.at) ? onSheet(places[place.at](), place.at) : places[place.at]()}
      </>
    );
    rail = (plan) => (
      <>
        <div role="group" aria-label="Whose pins">
          {[["board", "Everyone"], ["following", "Following"]].map(([at, label]) => <button key={at} type="button" aria-pressed={place.at === at} onClick={() => turn({ at })} className="st-hand">{label}</button>)}
        </div>
        {onBoard ? <News joinedAt={joinedAt} following={place.at === "following"} lastVisit={lastVisit} now={now} again={plan.wide} /> : null}
      </>
    );
    const key = (label, current, next) => <button key={label} type="button" aria-current={current ? "page" : undefined} aria-pressed={undefined} onClick={() => turn(next)} className={`st-hand st-button ${current ? "st-on" : ""}`}>{label}</button>;
    keys = (
      <>
        {key("People", place.at === "people", { at: "people" })}
        {key("You", onPage, { at: "page", who: profile.handle })}
        {key("Pocket", place.at === "pocket", { at: "pocket" })}
        {owner ? key("Desk", place.at === "desk", { at: "desk" }) : null}
        {key("New pin", place.at === "write", { at: "write" })}
      </>
    );
    line = (hung) => <Line people={RESIDENTS} spot={spot} words={place.at === "find" ? place.words : ""} hung={hung} onLine={onLine} />;
  }
  deep.current = place.at !== "board";
  stepBack.current = back;

  return (
    <Hour.Provider value={hour}>
    <Room programId="bulletin" title="Bulletin" planOf={changing || place.at === "write" ? planNear : planGreen} draw={drawGreen} foot={false} shrinks onStep={onStep} onClose={closeProgram}>
      {({ plan, place: lay }) => (
        <div className="st-green" data-tall={plan.tall || undefined}>
          {plan.docks ? <div className="st-notes-desk-docks" style={lay(plan.docks)}><RadioDock /><ClockDock onOpen={() => openFrom("clock", { focus: null }, { view: "timers" })} rest={null} /></div> : null}
          {plan.search && line ? <div className="st-green-search" style={lay(plan.search)}>{line(true)}</div> : null}
          <div className="st-green-rail" style={lay(plan.rail)}>{rail?.(plan)}</div>
          <div ref={bodyRef} className="st-cork" style={{ ...lay(plan.cork), "--cork": cork ?? "none" }}>
            {!plan.search && line && ["board", "following", "find"].includes(place.at) ? line(false) : null}
            {typeof inside === "function" ? inside(plan) : inside}
          </div>
          <nav aria-label="Bulletin" className="st-bench-keys st-green-keys" data-fill style={lay(plan.keys)}>{keys}</nav>
        </div>
      )}
    </Room>
    </Hour.Provider>
  );
}
