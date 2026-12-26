import { Fragment } from "react";
import Post from "@/components/sparetime/bulletin/Post";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { dayHeading, dayOf, seenFrom, startsDay } from "@/lib/bulletin";

/** Posts day by day, newest first, with a line where you left off, and an end. */
export default function Posts({ query, lastVisit = 0, now, empty, onPerson, onDelete, onPin, pinnedId = null }) {
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Reading the board…</p>;
  if (query.isError && !query.data) return <div className="py-4"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></div>;
  const posts = query.data.pages.flatMap((page) => page.posts).filter(({ id }) => id !== pinnedId); // already at the top
  if (!posts.length && !query.hasNextPage) return pinnedId ? null : empty;
  const line = seenFrom(posts, lastVisit);
  return (
    <div className="space-y-5">
      {posts.map((post, index) => (
        <Fragment key={post.id}>
          {index === line ? <p className="border-y border-dashed border-[var(--st-border-strong)] py-2 text-center text-sm">You were here {dayOf(lastVisit, now)}. Below is what you’ve seen.</p> : null}
          {startsDay(posts, index) ? <h3 className="pt-1 text-center text-[15px] font-semibold">{dayHeading(post.postedAt, now)}</h3> : null}
          <Post post={post} now={now} onPerson={onPerson} onDelete={onDelete} onPin={onPin} />
        </Fragment>
      ))}
      <div className="py-3 text-center">
        {query.hasNextPage ? (
          <button type="button" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()} className="st-hand st-button">{query.isFetchingNextPage ? "Reading…" : "Older posts"}</button>
        ) : <p className="text-[15px] text-[var(--st-ink-soft)]">That’s everything.</p>}
        {query.isFetchNextPageError ? <p role="alert" className="mt-2 text-sm">Those didn’t load. Try again.</p> : null}
      </div>
    </div>
  );
}
