import { useState } from "react";
import Care from "@/components/sparetime/bulletin/Care";
import Marked from "@/components/sparetime/bulletin/Marked";
import Picture from "@/components/sparetime/bulletin/Picture";
import ShareCard from "@/components/sparetime/bulletin/ShareCard";
import { postedTime, postedWhen } from "@/lib/bulletin";

const QUIET = "st-hand st-tap-row text-sm text-[var(--st-ink-soft)] underline underline-offset-4 hover:text-[var(--st-ink)]";

/** One pin, on the paper it was written on. Anyone can open it to answer; your own can be kept at the top of your page, or taken down. */
export default function Post({ post, now, kept = false, dated = false, words, pocket, care, onPerson, onOpen, onDelete, onKeep, onPocket }) {
  const [asking, setAsking] = useState(false);
  const [more, setMore] = useState(false);
  const [state, setState] = useState("still"); // "still" | "busy" | "failed"
  const { author, text, share, paper, postedAt, mine, answers = 0, standing } = post;
  const name = author.name || `@${author.handle}`;

  const attempt = async (action) => {
    setState("busy");
    try {
      await action();
      setState("still");
    } catch {
      setState("failed");
    }
  };

  return (
    <article data-paper={paper} aria-label={`Pin by ${name}`} className="st-slip">
      <header className="flex items-center gap-3">
        <Picture id={author.picture} size={48} />
        <div className="min-w-0 flex-1 leading-snug">
          {onPerson
            ? <button type="button" onClick={() => onPerson(author.handle)} className="st-hand st-tap block max-w-full truncate text-left text-[16px] font-semibold underline decoration-[var(--st-line)] underline-offset-4 hover:decoration-[var(--st-ink)]">{name}</button>
            : <p className="truncate text-[16px] font-semibold">{name}</p>}
          <p className="break-words text-sm text-[var(--st-ink-soft)]">{author.name ? `@${author.handle} · ` : ""}{author.resident ? "Resident · " : ""}<time dateTime={new Date(postedAt).toISOString()}>{dated ? postedWhen(postedAt, now) : postedTime(postedAt, now)}</time></p>
        </div>
      </header>
      {standing ? <p className="border border-dashed border-[var(--st-border-strong)] p-3 text-[15px] leading-snug">{standing === "down" ? "This was taken down for breaking the house rules. Only you can see it now." : "Some people reported this, so it’s waiting to be looked at. Only you can see it until then."}</p> : null}
      {text ? <p className="st-slip-words"><Marked text={text} words={words} /></p> : null}
      {share ? <ShareCard share={share} words={words} /> : null}
      {author.signature ? <p className="st-slip-signature">{author.signature}</p> : null}
      {onOpen || onPocket || (mine && onDelete) ? (
        <footer className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {asking ? (
            <div role="group" aria-label="Take down this pin?" className="flex flex-wrap items-center gap-2 text-[15px]">
              <span>{state === "failed" ? "It couldn’t be deleted. Try again?" : "Take this down for good?"}</span>
              <button type="button" disabled={state === "busy"} onClick={() => attempt(() => onDelete(post.id))} className="st-hand st-button st-button-quiet">{state === "busy" ? "Taking it down…" : "Take it down"}</button>
              <button type="button" autoFocus disabled={state === "busy"} onClick={() => { setAsking(false); setState("still"); }} className="st-hand st-button st-button-quiet">Keep it</button>
            </div>
          ) : (
            <>
              {onOpen && !standing ? <button type="button" onClick={() => onOpen(post.id)} className={QUIET}>{answers ? `${answers} ${answers === 1 ? "answer" : "answers"}` : "Answer"}</button> : null}
              {onPocket && !standing ? <button type="button" aria-pressed={pocket?.has(post.id)} disabled={state === "busy"} onClick={() => attempt(() => onPocket(post.id, !pocket?.has(post.id)))} className={QUIET}>{pocket?.has(post.id) ? "In your pocket" : "Pocket"}</button> : null}
              {mine && onKeep && !standing ? <button type="button" disabled={state === "busy"} onClick={() => attempt(() => onKeep(kept ? null : post.id))} className={QUIET}>{kept ? "Take off the top" : "Keep at the top"}</button> : null}
              {mine && onDelete ? <button type="button" onClick={() => { setAsking(true); setState("still"); }} className={QUIET}>Take down</button> : null}
              {!mine && care ? <button type="button" aria-expanded={more} aria-label={`More about this pin by ${name}`} onClick={() => setMore(!more)} className={QUIET}>More</button> : null}
              {state === "failed" ? <span role="alert" className="text-sm">That didn’t work. Try again.</span> : null}
            </>
          )}
        </footer>
      ) : null}
      {more ? <Care kind="pin" id={post.id} person={author} care={care} onClose={() => setMore(false)} /> : null}
    </article>
  );
}
