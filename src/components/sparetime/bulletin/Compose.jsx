import { useEffect, useRef, useState } from "react";
import Post from "@/components/sparetime/bulletin/Post";
import ShareCard from "@/components/sparetime/bulletin/ShareCard";
import SharePicker from "@/components/sparetime/bulletin/SharePicker";
import Swatches from "@/components/sparetime/bulletin/Swatches";
import { PAPERS, POST_LENGTH, lengthOf, readPost } from "@/lib/bulletin";
import { dropDraft, keepDraft, readDraft } from "@/lib/bulletin-draft";
import { promptFor } from "@/lib/bulletin-prompts";
import { pinSound } from "@/lib/system-sounds";

/** Writing a post: words, something from Sparetime, or both, on the paper you choose. Always looked over first. */
export default function Compose({ profile, now, alone, onWrite, onPosted, onCancel }) {
  const [draft, setDraft] = useState(readDraft);
  const [picking, setPicking] = useState(false);
  const [looking, setLooking] = useState(null); // the finished post, being looked over
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const headingRef = useRef(null);
  const shareRef = useRef(null);
  const sending = useRef(false); // known at once, before the button can redraw
  const left = POST_LENGTH - lengthOf(draft.text);

  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [looking]);
  const change = (patch) => {
    const next = { ...draft, ...patch };
    keepDraft(next);
    setDraft(next);
    setProblem("");
  };
  const donePicking = (patch) => {
    if (patch) change(patch);
    setPicking(false);
    requestAnimationFrame(() => shareRef.current?.focus());
  };
  const look = (event) => {
    event.preventDefault();
    const post = readPost(draft);
    if (post.problem) setProblem(post.problem);
    else setLooking({ id: "preview", ...post, postedAt: Date.now(), author: profile });
  };
  const send = async () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setProblem("");
    try {
      const { text, share, paper } = looking;
      const result = await onWrite({ text, share, paper });
      if (result.post) {
        dropDraft();
        pinSound();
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
      <section className="space-y-5">
        <div>
          {heading("Look it over")}
          <p className="mt-1 text-[15px] leading-snug">{alone ? "This is how it will look." : "This is how everyone on Bulletin will see it."} It can be deleted later, but not changed.</p>
        </div>
        <Post post={looking} now={looking.postedAt} />
        {trouble}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={send} className="st-hand st-button st-button-primary">{busy ? "Pinning it up…" : "Pin it up"}</button>
          <button type="button" disabled={busy} onClick={() => { setLooking(null); setProblem(""); }} className="st-hand st-button">Keep writing</button>
        </div>
      </section>
    );
  }
  return (
    <form onSubmit={look} className="space-y-5">
      {heading("New post")}
      <div className="space-y-1.5">
        <label htmlFor="bulletin-text" className="sr-only">Your words</label>
        <div data-paper={draft.paper} className="st-slip">
          <textarea id="bulletin-text" rows={5} value={draft.text} placeholder={promptFor(new Date(now))} aria-describedby="bulletin-left" onChange={(event) => change({ text: event.target.value })} className="st-slip-words st-slip-write" />
        </div>
        <p id="bulletin-left" className={`text-right text-sm tabular-nums ${left < 0 ? "font-semibold" : "text-[var(--st-ink-soft)]"}`}>{left < 0 ? `${-left} too many` : `${left} left`}</p>
      </div>
      <Swatches label="Paper" name="bulletin-paper" options={PAPERS} chosen={draft.paper} onChoose={(paper) => change({ paper })} sample={(id) => <span aria-hidden="true" data-paper={id} className="st-slip-sample">Aa</span>} />
      {picking ? (
        <SharePicker onChoose={(share) => donePicking({ share })} onCancel={() => donePicking()} />
      ) : (
        <div className="space-y-2">
          {draft.share ? <ShareCard share={draft.share} /> : null}
          <div className="flex flex-wrap gap-2">
            <button ref={shareRef} type="button" onClick={() => setPicking(true)} className="st-hand st-button">{draft.share ? "Share something else" : "Share something"}</button>
            {draft.share ? <button type="button" onClick={() => change({ share: null })} className="st-hand st-button">Take it off</button> : null}
          </div>
        </div>
      )}
      {trouble}
      <div className="flex flex-wrap gap-2 border-t border-[var(--st-line)] pt-4">
        <button type="submit" disabled={left < 0 || (!draft.text.trim() && !draft.share)} className="st-hand st-button st-button-primary">Look it over</button>
        <button type="button" onClick={onCancel} className="st-hand st-button">Not now</button>
      </div>
    </form>
  );
}
