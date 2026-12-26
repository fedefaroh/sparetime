import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Blocks from "@/components/sparetime/bulletin/Blocks";
import Board from "@/components/sparetime/bulletin/Board";
import Compose from "@/components/sparetime/bulletin/Compose";
import Connections from "@/components/sparetime/bulletin/Connections";
import Desk from "@/components/sparetime/bulletin/Desk";
import Found from "@/components/sparetime/bulletin/Found";
import Join from "@/components/sparetime/bulletin/Join";
import Line from "@/components/sparetime/bulletin/Line";
import Masthead from "@/components/sparetime/bulletin/Masthead";
import People from "@/components/sparetime/bulletin/People";
import PinPage from "@/components/sparetime/bulletin/PinPage";
import Pocket from "@/components/sparetime/bulletin/Pocket";
import Profile from "@/components/sparetime/bulletin/Profile";
import { HouseRules, Privacy } from "@/components/sparetime/bulletin/Rules";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useBulletin } from "@/hooks/useBulletin";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMinute } from "@/hooks/useMinute";
import { useAuth } from "@/lib/AuthContext";
import { accountState } from "@/lib/account";
import { FOR_GOOD, dayOf } from "@/lib/bulletin";
import { keepDraft, readDraft } from "@/lib/bulletin-draft";
import { RESIDENTS, isOn } from "@/lib/bulletin-residents";
import { FIRST_PICTURE } from "@/lib/bulletin-pictures";
import { dayPart } from "@/lib/day-part";
import { greeting } from "@/lib/person";
import { pauseRadio, playRadio, selectStation } from "@/lib/playback";

const VIEWS = ["people", "following", "pocket", "rules", "privacy", "blocks", "desk"];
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
 * Bulletin: a noticeboard with people around it. It opens straight onto the board: signed in,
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

  let inside;
  if (state === "error") inside = <Trouble onRetry={() => auth.refresh().catch(() => {})} />;
  else if (me.isError) inside = <Trouble busy={me.isFetching} onRetry={() => me.refetch()} />;
  else if (visit.isError) inside = <Trouble busy={visit.isFetching} onRetry={() => visit.refetch()} />;
  else if (me.isSuccess && !profile) inside = <Join onJoined={setMe} />;
  else if (!profile || !visit.data) inside = <p role="status" className="py-8 text-center text-[15px] text-[var(--st-ink-soft)]">One moment…</p>;
  else {
    const { lastVisit, joinedAt, pausedUntil, owner } = visit.data;
    const care = { alone, owner, onReport: report, onBlock: block, onSettle: settle };
    const onPage = place.at === "page" && place.who === profile.handle;
    const here = RESIDENTS.filter((resident) => isOn(resident, now)).length;
    const tab = (label, current, next) => (
      <button type="button" aria-current={current ? "page" : undefined} onClick={() => turn(next)} className={`st-hand st-button ${current ? "st-on" : ""}`}>{label}</button>
    );
    const onPerson = (handle) => go({ at: "page", who: handle });
    const pins = { care, pocket, onPocket: putInPocket, onPerson, onOpen: (id) => go({ at: "pin", id }), onDelete: remove, onKeep: keep };
    const places = {
      board: () => <Board key={place.at} joinedAt={joinedAt} following={place.at === "following"} lastVisit={lastVisit} now={now} settled={profile.picture !== FIRST_PICTURE || Boolean(profile.about) || profile.wallpaper !== "none"} followsAny={follows.size > 0} onPage={() => turn({ at: "page", who: profile.handle })} onFollowing={(on) => turn({ at: on ? "following" : "board" })} onWrite={() => turn({ at: "write" })} onPeople={() => turn({ at: "people" })} {...pins} />,
      people: () => <People joinedAt={joinedAt} alone={alone} follows={follows} onPerson={onPerson} onFollow={follow} />,
      write: () => <Compose profile={profile} now={now} alone={alone} onWrite={write} onCancel={() => turn({ at: "board" })} onPosted={() => turn({ at: "board" })} />,
      page: () => <Profile key={place.who} joinedAt={joinedAt} handle={place.who} now={now} alone={alone} follows={follows} onFollow={follow} onList={(list) => go({ at: "list", who: place.who, list })} onPocketed={() => go({ at: "pocket" })} onSave={save} onSaved={(next) => next.handle !== place.who && turn({ at: "page", who: next.handle })} {...pins} />,
      list: () => <Connections joinedAt={joinedAt} handle={place.who} list={place.list} me={profile} follows={follows} onPerson={onPerson} onFollow={follow} onList={(list) => travel(searchOf({ ...place, list }))} />,
      pin: () => <PinPage key={place.id} joinedAt={joinedAt} id={place.id} now={now} onPerson={onPerson} onAnswer={answer} onRemoveAnswer={removeAnswer} onDelete={async (id) => { await remove(id); back(); }} onKeep={keep} pocket={pocket} onPocket={putInPocket} care={care} />,
      find: () => <Found joinedAt={joinedAt} words={place.words} section={place.section} oldest={place.oldest} now={now} me={profile} follows={follows} onFollow={follow} onSection={(section) => travel(searchOf({ ...place, section }))} onOldest={(oldest) => travel(searchOf({ ...place, section: "pins", oldest }))} {...pins} />,
      rules: () => <HouseRules />,
      privacy: () => <Privacy />,
      blocks: () => <Blocks handles={blocks} onBlock={block} />,
      ...(owner ? { desk: () => <Desk now={now} onSettle={settle} onPause={pause} /> } : {}),
      pocket: () => <Pocket joinedAt={joinedAt} now={now} {...pins} />,
    };
    const deep = ["pin", "find", "list", "pocket", "rules", "privacy", "blocks"].includes(place.at) || (place.at === "page" && !onPage);
    inside = (
      <div className="space-y-6">
        <Masthead greeting={greeting(dayPart(new Date(now)), profile.name)}>{here} on the line. {lastVisit ? `You were last here ${dayOf(lastVisit, now)}.` : "It’s good to have you."}</Masthead>
        <Line people={RESIDENTS} spot={spot} words={place.at === "find" ? place.words : ""} onLine={onLine} />
        <nav aria-label="Bulletin" className="flex flex-wrap gap-2">
          {tab("Board", place.at === "board" || place.at === "following", { at: "board" })}
          {tab("People", place.at === "people", { at: "people" })}
          {tab("You", onPage, { at: "page", who: profile.handle })}
          {tab("New pin", place.at === "write", { at: "write" })}
          {owner ? tab("Desk", place.at === "desk", { at: "desk" }) : null}
        </nav>
        {pausedUntil ? <p role="status" className="border border-dashed border-[var(--st-border-strong)] p-3 text-[15px] leading-snug">{pausedUntil === FOR_GOOD ? "Your account can read Bulletin, but it can no longer write here." : `Your account is paused until ${dayOf(pausedUntil, now, true)}. You can still read.`}</p> : null}
        {deep ? <button type="button" onClick={back} className="st-hand st-button st-button-quiet"><span aria-hidden="true">&larr;</span> Back</button> : null}
        {(places[place.at] ?? places.board)()}
        <footer className="space-y-2 border-t border-[var(--st-line)] pt-3 text-sm leading-snug text-[var(--st-ink-soft)]">
          {alone ? <p>You’re here without an account, so what you pin up stays on this device and only you can see it.</p> : null}
          <ul className="flex flex-wrap gap-x-4">
            {[["rules", "House rules"], ["privacy", "What Bulletin keeps"], ["blocks", "Blocked and hidden"]].map(([at, label]) => (
              <li key={at}><button type="button" onClick={() => go({ at })} className="st-hand min-h-[2.25rem] underline underline-offset-4 hover:text-[var(--st-ink)]">{label}</button></li>
            ))}
          </ul>
        </footer>
      </div>
    );
  }

  return (
    <ProgramWindow title="Bulletin" onClose={closeProgram} bodyRef={bodyRef}>
      <div className="st-bulletin mx-auto w-full max-w-[42rem]">{inside}</div>
    </ProgramWindow>
  );
}
