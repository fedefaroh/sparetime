import { useState } from "react";
import Picture from "@/components/sparetime/bulletin/Picture";
import ShareCard from "@/components/sparetime/bulletin/ShareCard";
import { postedWhen } from "@/lib/bulletin";

/** One post: who, when, what they wrote and what they shared. Your own can be deleted. */
export default function Post({ post, now, onPerson, onDelete }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState("still"); // "still" | "busy" | "failed"
  const { author, text, share, postedAt, mine } = post;

  const remove = async () => {
    setState("busy");
    try {
      await onDelete(post.id);
    } catch {
      setState("failed");
    }
  };

  return (
    <article className="flex gap-3 py-4" aria-label={`Post by ${author.name || author.handle}`}>
      <Picture id={author.picture} size={44} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          {onPerson ? (
            <button type="button" onClick={() => onPerson(author.handle)} className="st-hand min-w-0 max-w-full truncate text-left text-[15px] font-semibold underline decoration-[var(--st-line)] underline-offset-4 hover:decoration-[var(--st-ink)]">
              {author.name || `@${author.handle}`}
            </button>
          ) : <span className="min-w-0 truncate text-[15px] font-semibold">{author.name || `@${author.handle}`}</span>}
          {author.name ? <span className="text-sm text-[var(--st-ink-soft)]">@{author.handle}</span> : null}
          <time dateTime={new Date(postedAt).toISOString()} className="text-sm text-[var(--st-ink-soft)]">{postedWhen(postedAt, now)}</time>
        </div>
        {text ? <p className="whitespace-pre-wrap break-words text-[16px] leading-relaxed">{text}</p> : null}
        {share ? <ShareCard share={share} /> : null}
        {mine && onDelete ? (
          asking ? (
            <div role="group" aria-label="Delete this post?" className="flex flex-wrap items-center gap-2 text-[15px]">
              <span>{state === "failed" ? "It couldn’t be deleted. Try again?" : "Delete this for good?"}</span>
              <button type="button" disabled={state === "busy"} onClick={remove} className="st-hand st-button st-button-quiet">{state === "busy" ? "Deleting…" : "Delete"}</button>
              <button type="button" autoFocus disabled={state === "busy"} onClick={() => { setAsking(false); setState("still"); }} className="st-hand st-button st-button-quiet">Keep it</button>
            </div>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="st-hand min-h-[2rem] text-sm text-[var(--st-ink-soft)] underline underline-offset-4 hover:text-[var(--st-ink)]">Delete</button>
          )
        ) : null}
      </div>
    </article>
  );
}
