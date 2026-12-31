import { useEffect, useRef, useState } from "react";
import Paper from "@/components/sparetime/chat/Paper";
import Cut from "@/components/sparetime/home/Cut";
import { MOST } from "@/lib/chat-saved";

/** What's been said, on the paper, and the slot to put the next thing in. `printing` is how many letters of the last line are out. */
export default function Talk({ plan, place, part, chat, printing, thinking, placeName, names, onSay, onTyping, onOpen, onKeep }) {
  const [text, setText] = useState(""), inputRef = useRef(null), { person } = chat, lines = chat.talks[0]?.lines ?? [], last = lines.length - 1;
  useEffect(() => () => onTyping(false), [onTyping]);
  const tell = (words) => { if (onSay(words)) { setText(""); onTyping(false); } };
  const send = (event) => {
    event.preventDefault();
    if (!text.trim()) { inputRef.current.focus(); return; }
    tell(text);
  };
  return (
    <>
      {plan.says ? <div className="st-chat-says" style={place(plan.says)}><h2><Cut room={plan.says.w * plan.scale * 0.55}>{person.name}</Cut></h2><p>{placeName}</p></div> : null}
      <Paper plan={plan} place={place} box={plan.roll} part={part} foot={`${last} ${printing} ${thinking}`} label={`Your talk with ${person.name}`}>
        <p className="st-chat-note">A sketch: {person.name} works these out without a real AI, and says when they don’t know. The real one comes later.</p>
        {lines.map((one, i) => {
          const out = i === last && printing !== null ? printing : null;
          return (
            <div key={i} className="st-chat-line" data-who={one.who}>
              <b>{one.who === "me" ? chat.me || "You" : person.name}</b>
              <p>{out === null ? one.text : <><span aria-hidden="true">{one.text.slice(0, out)}</span><span className="sr-only">{one.text}</span></>}</p>
              {one.slip && out === null ? (
                <div className="st-chat-slip"><h3>{one.slip.title}</h3><ul>{one.slip.lines.map((row) => <li key={row}>{row}</li>)}</ul><button type="button" aria-disabled={one.slip.kept} onClick={() => { if (!one.slip.kept) onKeep(i, one.slip); }} className="st-hand st-chat-key">{one.slip.kept ? "It’s in Notes" : "Keep in Notes"}</button></div>
              ) : null}
              {one.open && names[one.open] && out === null ? <button type="button" onClick={() => onOpen(one.open)} className="st-hand st-chat-key">{`Open ${names[one.open]}`}</button> : null}
            </div>
          );
        })}
        {!thinking && printing === null && lines[last]?.chips ? <div className="st-chat-chips" role="group" aria-label="Things you could say">{lines[last].chips.map((words) => <button key={words} type="button" onClick={() => tell(words)} className="st-hand st-chat-key">{words}</button>)}</div> : null}
        {thinking ? <p className="st-chat-wait">{`${person.name} is thinking`}</p> : null}
        <p className="sr-only" role="status">{lines[last]?.who === "them" && !thinking ? lines[last].text : ""}</p>
      </Paper>
      <form className="st-chat-entry" style={place(plan.entry)} onSubmit={send}>
        <input ref={inputRef} value={text} maxLength={MOST.said} aria-label={`Say something to ${person.name}`} placeholder="Say something" autoComplete="off" enterKeyHint="send" onChange={(event) => { setText(event.target.value); onTyping(event.target.value !== ""); }} onBlur={() => onTyping(false)} />
        <button type="submit" data-ready="" className="st-hand st-button">Say it</button>
      </form>
    </>
  );
}
