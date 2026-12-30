import { useCallback, useContext, useEffect, useRef, useState } from "react";
import Choices from "@/components/sparetime/bulletin/Choices";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import { Stamp } from "@/components/sparetime/bulletin/Picture";
import Post from "@/components/sparetime/bulletin/Post";
import ShareCard from "@/components/sparetime/bulletin/ShareCard";
import SharePicker from "@/components/sparetime/bulletin/SharePicker";
import { PAPERS, POST_LENGTH, lengthOf, readPost } from "@/lib/bulletin";
import { dropDraft, keepDraft, readDraft } from "@/lib/bulletin-draft";
import { drawDesk, drawPad } from "@/lib/bulletin-paper";
import { promptFor } from "@/lib/bulletin-prompts";
import { pinSound } from "@/lib/system-sounds";

const PADS = PAPERS.map((one) => ({ ...one, piece: drawPad(one.id) }));

/** Writing a post, at a desk: words, something from Sparetime, or both, on the paper you choose. Always looked over first. */
export default function Compose({ profile, now, alone, onWrite, onPosted, onCancel }) {
  const [draft, setDraft] = useState(readDraft);
  const [picking, setPicking] = useState(false);
  const [looking, setLooking] = useState(null); // the finished post, being looked over
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const headingRef = useRef(null);
  const shareRef = useRef(null);
  const sending = useRef(false); // known at once, before the button can redraw
  const part = useContext(Hour), desk = useCallback((w, h) => drawDesk(w, h, part), [part]);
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

  const heading = (text) => <Strip as="h3" ref={headingRef} tabIndex={-1}>{text}</Strip>;
  const trouble = problem ? <Strip role="alert">{problem}</Strip> : null;
  if (looking) {
    return (
      <section className="st-writing-desk st-fill">
        <Drawn draw={desk} />
        <div className="st-writing-desk-paper"><Post post={looking} now={looking.postedAt} loose /></div>
        <div className="st-writing-desk-side">
          {heading("Look it over")}
          <Leaf of="over" loose className="st-form-leaf"><p>{alone ? "This is how it will look." : "This is how everyone on Bulletin will see it."} It can be taken down later, but not changed.</p></Leaf>
          {trouble}
          <div className="st-bench-keys" data-fill>
            <button type="button" disabled={busy} onClick={() => { setLooking(null); setProblem(""); }} className="st-hand st-button">Keep writing</button>
            <button type="button" disabled={busy} onClick={send} className="st-hand st-button st-key-main">{busy ? "Pinning it up…" : "Pin it up"}</button>
          </div>
        </div>
      </section>
    );
  }
  return (
    <form onSubmit={look} className="st-writing-desk st-fill">
      <Drawn draw={desk} />
      <div className="st-writing-desk-paper">
        <Leaf of="writing" paper={draft.paper} loose className="st-post st-post-writing">
          <label htmlFor="bulletin-text" className="sr-only">Your words</label>
          <textarea id="bulletin-text" rows={5} value={draft.text} placeholder={promptFor(new Date(now))} aria-describedby="bulletin-left" onChange={(event) => change({ text: event.target.value })} className="st-post-words" />
          {draft.share ? <ShareCard share={draft.share} /> : null}
          <header>
            <div>
              <p className="st-post-name">{profile.name || `@${profile.handle}`}</p>
              <p id="bulletin-left" className="st-post-when" data-over={left < 0 || undefined}>{left < 0 ? `${-left} too many` : `Room for ${left} more`}</p>
            </div>
            <Stamp id={profile.picture} large />
          </header>
        </Leaf>
      </div>
      <div className="st-writing-desk-side">
        {heading("New pin")}
        <Choices label="Paper" name="bulletin-paper" wide={80} options={PADS} chosen={draft.paper} onChoose={(paper) => change({ paper })} />
        {picking ? <Leaf of="share" loose className="st-form-leaf"><SharePicker onChoose={(share) => donePicking({ share })} onCancel={() => donePicking()} /></Leaf> : (
          <div className="st-ownwall-does">
            <button ref={shareRef} type="button" onClick={() => setPicking(true)} className="st-hand st-button">{draft.share ? "Enclose something else" : "Enclose something from Sparetime"}</button>
            {draft.share ? <button type="button" onClick={() => change({ share: null })} className="st-hand st-button">Take it out</button> : null}
          </div>
        )}
        {trouble}
        <div className="st-bench-keys" data-fill>
          <button type="button" onClick={onCancel} className="st-hand st-button">Not now</button>
          <button type="submit" disabled={left < 0 || (!draft.text.trim() && !draft.share)} className="st-hand st-button st-key-main">Look it over</button>
        </div>
      </div>
    </form>
  );
}
