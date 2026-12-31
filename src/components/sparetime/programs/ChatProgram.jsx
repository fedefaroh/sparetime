import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Book from "@/components/sparetime/chat/Book";
import Make from "@/components/sparetime/chat/Make";
import Scene from "@/components/sparetime/chat/Scene";
import Talk from "@/components/sparetime/chat/Talk";
import ToDo from "@/components/sparetime/chat/ToDo";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useOpenFrom } from "@/hooks/useOpenFrom";
import { APP_STORE_PROGRAMS } from "@/lib/app-catalog";
import { isProgramFound } from "@/lib/availability";
import { GAMES, begin } from "@/lib/chat-games";
import { Living } from "@/lib/chat-living";
import { CHOICES, SHADED, isAnimal } from "@/lib/chat-person";
import { PLACES } from "@/lib/chat-places";
import { drawChatRoom, planChat } from "@/lib/chat-room";
import { CHAT_KEY, MANNERS, MOST, forget, freshTalk, keepSlip, learn, line, parseChat, parsePerson, say, tearUp } from "@/lib/chat-saved";
import { answerSound, sentSound } from "@/lib/chat-sounds";
import { answerTo, openingLine } from "@/lib/chat-voice";
import { createNote, loadNotes, updateNote } from "@/lib/notes-store";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {}, LETTER = 28; // ms for a letter to come out
const NAMES = Object.fromEntries(APP_STORE_PROGRAMS.filter(({ id }) => isProgramFound(id)).map(({ id, name }) => [id, name]));
const WHERE = { porch: "On the porch", lighthouse: "Up in the lighthouse", train: "On the night train", kitchen: "In the kitchen" };

/**
 * Sparetime Chat: somebody to talk to, who you made. What they can look like is in chat-person.js, where they sit in
 * chat-places.js, how they carry themself in chat-living.js, and what they say in chat-voice.js, which is written by hand for
 * now. The server can't know what's saved, so it's drawn on the device.
 */
export default function ChatProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <Chat /> : <div className="st-room-stage" />;
}

function Chat() {
  const closeProgram = useCloseProgram(), openFrom = useOpenFrom("sparetime-chat"), { reduceMotion } = useSparetime();
  const [chat, setChat] = useState(() => parseChat(readStoredString(CHAT_KEY)));
  const [at, setAt] = useState(chat.met ? "talk" : "make"), [kind, setKind] = useState("who");
  const [saved, setSaved] = useState(true), [printing, setPrinting] = useState(null), [thinking, setThinking] = useState(false), [lamp, setLamp] = useState(null);
  const [living] = useState(() => new Living()), now = useRef(chat);
  const { person } = chat, lines = chat.talks[0]?.lines ?? [], waiting = lines.at(-1)?.who === "me";
  const keep = useCallback((next) => { now.current = next; setChat(next); setSaved(writeStoredString(CHAT_KEY, JSON.stringify(next))); }, []);

  /** They say something: it comes out a letter at a time while they talk. */
  const speak = useCallback((next, reply) => {
    keep({ ...say(next, { who: "them", text: reply.say, ...(reply.slip ? { slip: reply.slip } : null), ...(reply.open ? { open: reply.open } : null) }, Date.now()), game: reply.game ?? null });
    answerSound();
    living.speak(reduceMotion ? 0 : (reply.say.length * LETTER) / 1000, reply.mood ?? "smile");
    setPrinting(reduceMotion ? null : 0);
  }, [keep, living, reduceMotion]);
  const long = lines.at(-1)?.text.length ?? 0;
  useEffect(() => {
    if (printing === null) return undefined;
    const timer = setTimeout(() => setPrinting(printing + 2 >= long ? null : printing + 2), LETTER * 2);
    return () => clearTimeout(timer);
  }, [printing, long]);
  // Whatever's said last by you gets an answer, even if you left before it came.
  useEffect(() => {
    if (!waiting || at !== "talk") return undefined;
    living.think(true); setThinking(true);
    const timer = setTimeout(() => {
      const before = now.current, heard = before.talks[0].lines, text = heard.at(-1).text, reply = answerTo(text, { ...before, talks: [{ ...before.talks[0], lines: heard.slice(0, -1) }] }, heard.length >> 1);
      const next = reply.learn ? { ...learn(before, reply.learn), ...(reply.learn.me ? { me: line(reply.learn.me, MOST.name) } : null) } : before;
      setThinking(false); speak(next, reply);
    }, 900 + ((long * 37) % 700));
    return () => { clearTimeout(timer); living.think(false); setThinking(false); };
  }, [waiting, at, long, living, speak]);

  const onSay = (text) => { if (waiting || printing !== null) return false; sentSound(); keep(say(now.current, { who: "me", text: line(text, MOST.said) }, Date.now())); return true; };
  const greet = (next, first = false) => { living.wave(); speak(next, { say: openingLine(next, first) }); };
  const onTyping = useCallback((yes) => { living.typing = yes; }, [living]);
  const change = (part) => { if (part.who || part.manner) living.wave(); keep({ ...now.current, person: parsePerson({ ...now.current.person, ...part }) }); };
  const surprise = () => { const any = (list) => list[Math.floor(Math.random() * list.length)][0], next = { place: any(PLACES), manner: any(MANNERS) }; for (const [one, list] of Object.entries(CHOICES)) next[one] = any(list); for (const [one, many] of Object.entries(SHADED)) next[`${one}Shade`] = Math.floor(Math.random() * many); living.wave(); keep({ ...now.current, person: parsePerson({ ...now.current.person, ...next }) }); };
  const settle = () => { setAt("talk"); const next = { ...now.current, met: true }; if (now.current.met) { keep(next); living.wave(); } else greet(next, !next.me); };
  const play = (id) => { setAt("talk"); setPrinting(null); const name = GAMES.find(([one]) => one === id)[1], next = say(now.current, { who: "me", text: `${name}?` }, Date.now()); speak(next, begin(id, next.talks[0].lines.length)); };
  const keepInNotes = (i, { title, lines: rows }) => { loadNotes(); const id = createNote(); updateNote(id, { title, body: rows.join("\n") }); keep(keepSlip(now.current, i)); };
  const tray = kind === "names" ? "names" : kind === "place" || kind === "manner" ? "four" : kind === "hair" && isAnimal(person) ? "five" : "eight", laid = at === "make" ? tray : at;
  const draw = useCallback((plan, part) => drawChatRoom(plan, part, laid), [laid]);
  const where = useMemo(() => WHERE[person.place], [person.place]);
  const keys = at === "talk" ? [["do", "Do something"], ["make", "Change them"], ["book", "Their book"]] : at === "make" ? [["any", "Surprise me"], ["done", "That’s them"]] : [["talk", "Back to talking"]];
  const go = (to) => { if (to === "any") surprise(); else if (to === "done") settle(); else setAt(to); };

  return (
    <Room programId="sparetime-chat" title="Sparetime Chat" heading={at === "make" ? "Who you’re talking to" : at === "book" ? "Their book" : at === "do" ? "Something to do" : "Sparetime Chat"} planOf={planChat} draw={draw} foot={false} shrinks onStep={() => (at === "talk" || (at === "make" && !chat.met) ? null : () => (at === "make" ? settle() : setAt("talk")))} onClose={closeProgram}>
      {({ plan, place, part }) => (
        <div className="st-vera st-chat" data-shape={plan.shape} data-short={plan.short ? "" : undefined}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          <Scene plan={plan} place={place} part={part} person={person} living={living} still={reduceMotion} lamp={lamp} onLamp={setLamp} onWave={() => living.wave()} />
          {plan.typing ? null : <div className="st-bench-keys" data-fill style={place(plan.keys)}>{keys.map(([id, name]) => <button key={id} type="button" data-ready={id === "done" ? "" : undefined} onClick={() => go(id)} className="st-hand st-button">{name}</button>)}</div>}
          {at === "talk" ? <Talk plan={plan} place={place} part={part} chat={chat} printing={printing} thinking={thinking} placeName={where} names={NAMES} onSay={onSay} onTyping={onTyping} onOpen={(id) => openFrom(id, { focus: null })} onKeep={keepInNotes} /> : null}
          {at === "make" ? <Make tray={tray} plan={plan} place={place} part={part} person={person} me={chat.me} kind={kind} onKind={setKind} onChange={change} onMe={(me) => keep({ ...now.current, me: line(me, MOST.name) })} /> : null}
          {at === "book" ? <Book plan={plan} place={place} part={part} chat={chat} onForget={(id) => keep(forget(now.current, id))} onAll={() => { keep({ ...now.current, me: "", facts: [], talks: [], game: null }); }} onFresh={() => { setAt("talk"); greet(freshTalk(now.current, Date.now())); }} onRead={(i) => { const { talks } = now.current; if (i) keep({ ...now.current, game: null, talks: [talks[i], ...talks.filter((_, k) => k !== i)] }); setAt("talk"); }} onTear={(i) => { keep(tearUp(now.current, i)); }} /> : null}
          {at === "do" ? <ToDo plan={plan} place={place} part={part} onPlay={play} /> : null}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
        </div>
      )}
    </Room>
  );
}
