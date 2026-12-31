import { useState } from "react";
import Paper from "@/components/sparetime/chat/Paper";

const when = (at) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** What a talk's known by: the first thing you said with a few words in it. */
const aboutOf = (lines) => { const mine = lines.filter(({ who }) => who === "me"); return (mine.find(({ text }) => text.split(" ").length > 2) ?? mine[0] ?? lines[0]).text; };

/** Their book: what they know about you, any of it yours to cross out, and the talks you've had. */
export default function Book({ plan, place, part, chat, onForget, onAll, onFresh, onRead, onTear }) {
  const [tab, setTab] = useState("known"), [asking, setAsking] = useState(false), { person, facts } = chat, talks = chat.talks.map((talk, i) => ({ ...talk, i })).filter(({ lines }) => lines.length);
  return (
    <>
      <div className="st-bench-keys" data-fill role="group" aria-label="The book" style={place(plan.tabs)}>
        <button type="button" aria-pressed={tab === "known"} onClick={() => setTab("known")} className="st-hand st-button">What they know</button>
        <button type="button" aria-pressed={tab === "talks"} onClick={() => setTab("talks")} className="st-hand st-button">Your talks</button>
      </div>
      <Paper key={tab} plan={plan} place={place} box={plan.page} part={part} label={tab === "known" ? "What they know" : "Your talks"}>
        {tab === "known" ? (
          <>
            <h2>{`What ${person.name} knows`}</h2>
            <p>{facts.length ? "It’s only ever this. Cross out anything you like, and it’s forgotten." : `Nothing yet. If you tell ${person.name} your name, or something you like, it’s written here where you can see it.`}</p>
            <ul className="st-chat-facts">{facts.map(({ id, text }) => <li key={id}><span>{text}.</span><button type="button" aria-label={`Cross out: ${text}`} onClick={() => onForget(id)} className="st-hand st-chat-key">Cross out</button></li>)}</ul>
          </>
        ) : (
          <>
            <h2>Your talks</h2>
            <p>{talks.length ? "The top one’s the one you’re having. They’re kept on this device and nowhere else." : "You haven’t said anything yet."}</p>
            {talks.length ? <button type="button" onClick={onFresh} className="st-hand st-chat-key">Start a new talk</button> : null}
            <ul className="st-chat-facts">{talks.map(({ at, lines, i }) => { const first = aboutOf(lines); return <li key={`${at}-${i}`}><span><b>{when(at)}</b> {first.length > 60 ? `${first.slice(0, 58).trim()}…` : first}</span><div><button type="button" aria-label={`Go back to: ${first}`} onClick={() => onRead(i)} className="st-hand st-chat-key">Read</button><button type="button" aria-label={`Tear up: ${first}`} onClick={() => onTear(i)} className="st-hand st-chat-key">Tear up</button></div></li>; })}</ul>
          </>
        )}
        {facts.length || talks.length ? <div className="st-chat-all">{asking ? <><p>Everything {person.name} knows and every talk will be gone, and can’t be brought back.</p><button type="button" onClick={() => { setAsking(false); onAll(); }} className="st-hand st-chat-key">Forget it all</button><button type="button" onClick={() => setAsking(false)} className="st-hand st-chat-key">Keep it</button></> : <button type="button" onClick={() => setAsking(true)} className="st-hand st-chat-key">Forget everything</button>}</div> : null}
      </Paper>
    </>
  );
}
