import { Fragment } from "react";
import Post from "@/components/sparetime/bulletin/Post";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { dayOf, seenFrom } from "@/lib/bulletin";

/** A list of posts, newest first, with a line where you left off, and an end. */
export default function Posts({ query, lastVisit = 0, now, empty, onPerson, onDelete }) {
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Reading the board…</p>;
  if (query.isError && !query.data) return <div className="py-4"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></div>;
  const posts = query.data.pages.flatMap((page) => page.posts);
  if (!posts.length && !query.hasNextPage) return <p className="py-8 text-center text-[15px] text-[var(--st-ink-soft)]">{empty}</p>;
  const line = seenFrom(posts, lastVisit);
  return (
    <div>
      <div className="divide-y divide-[var(--st-line)]">
        {posts.map((post, index) => (
          <Fragment key={post.id}>
            {index === line ? <p className="bg-[var(--st-surface-2)] py-2 text-center text-sm">You were here {dayOf(lastVisit, now)}. Below is what you’ve seen.</p> : null}
            <Post post={post} now={now} onPerson={onPerson} onDelete={onDelete} />
          </Fragment>
        ))}
      </div>
      <div className="border-t border-[var(--st-line)] py-5 text-center">
        {query.hasNextPage ? (
          <button type="button" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()} className="st-hand st-button">{query.isFetchingNextPage ? "Reading…" : "Older posts"}</button>
        ) : <p className="text-[15px] text-[var(--st-ink-soft)]">That’s everything.</p>}
        {query.isFetchNextPageError ? <p role="alert" className="mt-2 text-sm">Those didn’t load. Try again.</p> : null}
      </div>
    </div>
  );
}
