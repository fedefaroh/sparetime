import { useRef, useState } from "react";
import Care from "@/components/sparetime/bulletin/Care";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import { Stamp } from "@/components/sparetime/bulletin/Picture";
import Post from "@/components/sparetime/bulletin/Post";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { usePin } from "@/hooks/useBulletin";
import { POST_LENGTH, lengthOf, postedWhen } from "@/lib/bulletin";
import { pinSound } from "@/lib/system-sounds";

/** One answer, hung from the pin above it. */
function Answer({ answer, now, care, onPerson, onRemove }) {
  const [state, setState] = useState("still"); // "still" | "asking" | "busy" | "failed"
  const [more, setMore] = useState(false);
  const { author, text, postedAt, mine, standing } = answer;
  const remove = async () => {
    setState("busy");
    await onRemove(answer.id).catch(() => setState("failed"));
  };
  return (
    <Leaf as="li" of={answer.id} hold={author.hold} className="st-answer">
      <Stamp id={author.picture} />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-[var(--st-ink-soft)]">
          <button type="button" onClick={() => onPerson(author.handle)} className="st-hand st-tap text-[15px] font-semibold text-[var(--st-ink)] underline decoration-[var(--st-line)] underline-offset-4 hover:decoration-[var(--st-ink)]">{author.name || `@${author.handle}`}</button> · {postedWhen(postedAt, now)}
        </p>
        {standing ? <p className="text-sm italic">{standing === "down" ? "This was taken down for breaking the house rules. Only you can see it now." : "This is waiting to be looked at. Only you can see it until then."}</p> : null}
        <p className="mt-0.5 whitespace-pre-wrap break-words text-[16px] leading-relaxed">{text}</p>
        {mine ? (
          state === "still"
            ? <button type="button" onClick={() => setState("asking")} className="st-hand st-tap-row text-sm text-[var(--st-ink-soft)] underline underline-offset-4">Delete</button>
            : (
              <span role="group" aria-label="Delete this answer?" className="flex flex-wrap items-center gap-2 text-[15px]">
                {state === "failed" ? "It couldn’t be deleted. Try again?" : "Delete this for good?"}
                <button type="button" disabled={state === "busy"} onClick={remove} className="st-hand st-button st-button-quiet">Delete</button>
                <button type="button" autoFocus disabled={state === "busy"} onClick={() => setState("still")} className="st-hand st-button st-button-quiet">Keep it</button>
              </span>
            )
        ) : <button type="button" aria-expanded={more} aria-label={`More about this answer by ${author.name || author.handle}`} onClick={() => setMore(!more)} className="st-hand st-tap-row text-sm text-[var(--st-ink-soft)] underline underline-offset-4">More</button>}
        {more ? <Care kind="answer" id={answer.id} person={author} care={care} onClose={() => setMore(false)} /> : null}
      </div>
    </Leaf>
  );
}

/** One pin with everything said under it, and room to answer. */
export default function PinPage({ joinedAt, id, now, onPerson, onAnswer, onRemoveAnswer, onDelete, onKeep, pocket, onPocket, care }) {
  const query = usePin(joinedAt, id);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  if (query.isPending) return <Strip role="status">One moment…</Strip>;
  if (query.isError && !query.data) return <Leaf className="st-big-leaf"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></Leaf>;
  const { pin, answers } = query.data;
  if (!pin) return <Strip>That pin has been taken down.</Strip>;
  const left = POST_LENGTH - lengthOf(text);
  const send = async (event) => {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblem("");
    try {
      const result = await onAnswer(id, text);
      if (result.answer) {
        setText("");
        pinSound();
      } else setProblem(result.problem);
    } catch {
      setProblem("It didn’t go through. Your words are still here. Try again in a moment.");
    }
    sending.current = false;
    setBusy(false);
  };
  return (
    <div className="st-opened">
      <Post post={pin} now={now} dated onPerson={onPerson} onDelete={onDelete} onKeep={onKeep} pocket={pocket} onPocket={onPocket} care={care} />
      <div className="st-answers">
        <Strip as="h3">{answers.length ? `${answers.length} ${answers.length === 1 ? "answer" : "answers"}` : "Nobody has answered yet"}</Strip>
        {answers.length ? (
          <ul aria-label="Answers">
            {answers.map((answer) => <Answer key={answer.id} answer={answer} now={now} care={care} onPerson={onPerson} onRemove={onRemoveAnswer} />)}
          </ul>
        ) : null}
      <Leaf as="form" of="answer" paper="lined" hold="tape" onSubmit={send} className="st-answer-form">
        <label htmlFor="bulletin-answer" >Answer {pin.mine ? "your own pin" : pin.author.name || `@${pin.author.handle}`}</label>
        <textarea id="bulletin-answer" rows={3} value={text} aria-describedby="answer-left" onChange={(event) => { setText(event.target.value); setProblem(""); }} className="st-written" />
        <div className="flex items-center justify-between gap-3">
          <button type="submit" disabled={busy || left < 0 || !text.trim()} className="st-hand st-button st-button-primary">{busy ? "Sending…" : "Answer"}</button>
          <p id="answer-left" className={`text-sm tabular-nums ${left < 0 ? "font-semibold" : "text-[var(--st-ink-soft)]"}`}>{left < 0 ? `${-left} too many` : `${left} left`}</p>
        </div>
        <p role="alert" className="text-[15px] empty:hidden">{problem}</p>
      </Leaf>
      </div>
    </div>
  );
}
