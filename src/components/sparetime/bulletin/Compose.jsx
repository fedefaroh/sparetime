import { useEffect, useRef, useState } from "react";
import Post from "@/components/sparetime/bulletin/Post";
import { POST_LENGTH, lengthOf, readPost } from "@/lib/bulletin";
import { STATIONS } from "@/lib/radio-stations";

const EMPTY = { text: "", station: "" };
let kept = { owner: null, draft: EMPTY }; // an unfinished post, until this page closes

/** Writing a post: words, something from Sparetime, or both. It is always looked over before it goes up. */
export default function Compose({ profile, alone, onWrite, onPosted, onCancel }) {
  const [draft, setDraft] = useState(() => (kept.owner === profile.handle ? kept.draft : EMPTY));
  const [looking, setLooking] = useState(null); // the finished post, being looked over
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const headingRef = useRef(null);
  const sending = useRef(false); // known at once, before the button can redraw
  const left = POST_LENGTH - lengthOf(draft.text);
  const share = draft.station ? { kind: "radio", id: draft.station } : null;

  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [looking]);
  const change = (patch) => {
    const next = { ...draft, ...patch };
    kept = { owner: profile.handle, draft: next };
    setDraft(next);
    setProblem("");
  };
  const look = (event) => {
    event.preventDefault();
    const post = readPost({ text: draft.text, share });
    if (post.problem) setProblem(post.problem);
    else setLooking({ id: "preview", ...post, postedAt: Date.now(), author: profile });
  };
  const send = async () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblem("");
    try {
      const result = await onWrite({ text: looking.text, share: looking.share });
      if (result.post) {
        kept = { owner: null, draft: EMPTY };
        return onPosted();
      }
      setProblem(result.problem);
    } catch {
      setProblem("It didn’t go up. Your words are still here. Try again in a moment.");
    }
    sending.current = false;
    setBusy(false);
  };

  const heading = (text) => <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.375rem] leading-tight focus:outline-none">{text}</h3>;
  const trouble = <p role="alert" className="text-[15px] leading-snug empty:hidden">{problem}</p>;
  if (looking) {
    return (
      <section className="space-y-4">
        {heading("Look it over")}
        <p className="text-[15px] leading-snug">{alone ? "This is how it will look." : "This is how everyone on Bulletin will see it."} It can be deleted later, but not changed.</p>
        <div className="rounded-[var(--st-radius)] border border-[var(--st-border-strong)] px-4"><Post post={looking} now={looking.postedAt} /></div>
        {trouble}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={send} className="st-hand st-button st-button-primary">{busy ? "Posting…" : "Post it"}</button>
          <button type="button" disabled={busy} onClick={() => { setLooking(null); setProblem(""); }} className="st-hand st-button">Keep writing</button>
        </div>
      </section>
    );
  }
  return (
    <form onSubmit={look} className="space-y-4">
      {heading("New post")}
      <div className="space-y-1.5">
        <label htmlFor="bulletin-text" className="block text-[15px] font-semibold">Your words</label>
        <textarea id="bulletin-text" rows={5} value={draft.text} aria-describedby="bulletin-left" onChange={(event) => change({ text: event.target.value })} className="block w-full border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 py-2 text-[16px] leading-relaxed" />
        <p id="bulletin-left" className={`text-right text-sm tabular-nums ${left < 0 ? "font-semibold" : "text-[var(--st-ink-soft)]"}`}>{left < 0 ? `${-left} too many` : `${left} left`}</p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="bulletin-station" className="block text-[15px] font-semibold">Share a radio station</label>
        <select id="bulletin-station" value={draft.station} onChange={(event) => change({ station: event.target.value })} className="st-hand min-h-[var(--st-touch)] w-full max-w-[22rem] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]">
          <option value="">None</option>
          {STATIONS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        <p className="text-sm text-[var(--st-ink-soft)]">{alone ? "You can tune in right from the post." : "People can tune in right from your post."}</p>
      </div>
      {trouble}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={left < 0 || (!draft.text.trim() && !share)} className="st-hand st-button st-button-primary">Look it over</button>
        <button type="button" onClick={onCancel} className="st-hand st-button">Not now</button>
      </div>
    </form>
  );
}
