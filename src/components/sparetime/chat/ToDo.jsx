import { useState } from "react";
import Paper from "@/components/sparetime/chat/Paper";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { GAMES } from "@/lib/chat-games";
import { ICONS } from "@/lib/chat-icons";
import { TOPICS } from "@/lib/chat-topics";

/** What there is to do together, on the paper: things to play, and things to talk about. */
export default function ToDo({ plan, place, part, onPlay, onTopic }) {
  const [tab, setTab] = useState("play");
  return (
    <>
      <div className="st-bench-keys" data-fill role="group" aria-label="Something to do" style={place(plan.tabs)}>
        <button type="button" aria-pressed={tab === "play"} onClick={() => setTab("play")} className="st-hand st-button">Play</button>
        <button type="button" aria-pressed={tab === "topics"} onClick={() => setTab("topics")} className="st-hand st-button">Talk about</button>
      </div>
      <Paper key={tab} plan={plan} place={place} box={plan.page} part={part} label={tab === "play" ? "Things to play" : "Things to talk about"}>
        <h2>{tab === "play" ? "Something to do together" : "What shall we talk about?"}</h2>
        <ul className="st-chat-do" data-topics={tab === "topics" ? "" : undefined}>
          {tab === "play" ? GAMES.map(([id, name, what]) => <li key={id}><button type="button" onClick={() => onPlay(id)} className="st-hand"><Drawn w={30} h={30} scale={plan.scale} draw={ICONS[id]} /><span><b>{name}</b>{what}</span></button></li>) : TOPICS.map(({ id, name }, i) => <li key={id}><button type="button" onClick={() => onTopic(i)} className="st-hand"><Drawn w={30} h={30} scale={plan.scale} draw={ICONS[id]} /><b>{name}</b></button></li>)}
        </ul>
      </Paper>
    </>
  );
}
