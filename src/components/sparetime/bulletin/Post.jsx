import { useState } from "react";
import Picture from "@/components/sparetime/bulletin/Picture";
import ShareCard from "@/components/sparetime/bulletin/ShareCard";
import { dayHeading, postedTime } from "@/lib/bulletin";

const QUIET = "st-hand min-h-[2rem] text-sm text-[var(--st-ink-soft)] underline underline-offset-4 hover:text-[var(--st-ink)]";

/** One post, pinned up on the paper it was written on. Your own can be kept on your page, or deleted. */
export default function Post({ post, now, pinned = false, dated = false, onPerson, onDelete, onPin }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState("still"); // "still" | "busy" | "failed"
  const { author, text, share, paper, postedAt, mine } = post;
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
    <article data-paper={paper} aria-label={`Post by ${name}`} className="st-slip">
      <header className="flex items-center gap-3">
        <Picture id={author.picture} size={48} />
        <div className="min-w-0 flex-1 leading-snug">
          {onPerson
            ? <button type="button" onClick={() => onPerson(author.handle)} className="st-hand block max-w-full truncate text-left text-[16px] font-semibold underline decoration-[var(--st-line)] underline-offset-4 hover:decoration-[var(--st-ink)]">{name}</button>
            : <p className="truncate text-[16px] font-semibold">{name}</p>}
          <p className="truncate text-sm text-[var(--st-ink-soft)]">{author.name ? `@${author.handle} · ` : ""}<time dateTime={new Date(postedAt).toISOString()}>{dated && dayHeading(postedAt, now) !== "Today" ? `${dayHeading(postedAt, now)}, ` : ""}{postedTime(postedAt, now)}</time></p>
        </div>
      </header>
      {text ? <p className="st-slip-words">{text}</p> : null}
      {share ? <ShareCard share={share} /> : null}
      {author.signature ? <p className="st-slip-signature">{author.signature}</p> : null}
      {mine && onDelete ? (
        <footer className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {asking ? (
            <div role="group" aria-label="Delete this post?" className="flex flex-wrap items-center gap-2 text-[15px]">
              <span>{state === "failed" ? "It couldn’t be deleted. Try again?" : "Take this down for good?"}</span>
              <button type="button" disabled={state === "busy"} onClick={() => attempt(() => onDelete(post.id))} className="st-hand st-button st-button-quiet">{state === "busy" ? "Deleting…" : "Delete"}</button>
              <button type="button" autoFocus disabled={state === "busy"} onClick={() => { setAsking(false); setState("still"); }} className="st-hand st-button st-button-quiet">Keep it</button>
            </div>
          ) : (
            <>
              {onPin ? <button type="button" disabled={state === "busy"} onClick={() => attempt(() => onPin(pinned ? null : post.id))} className={QUIET}>{pinned ? "Unpin from your page" : "Pin to your page"}</button> : null}
              <button type="button" onClick={() => { setAsking(true); setState("still"); }} className={QUIET}>Delete</button>
              {state === "failed" ? <span role="alert" className="text-sm">That didn’t work. Try again.</span> : null}
            </>
          )}
        </footer>
      ) : null}
    </article>
  );
}
