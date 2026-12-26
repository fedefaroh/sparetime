import Slips from "@/components/sparetime/bulletin/Slips";
import Trouble from "@/components/sparetime/bulletin/Trouble";

/** A long list of pins, a page at a time, newest first, to an end. */
export default function Posts({ query, empty, keptId = null, ...rest }) {
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Reading the board…</p>;
  if (query.isError && !query.data) return <div className="py-4"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></div>;
  const posts = query.data.pages.flatMap((page) => page.posts).filter(({ id }) => id !== keptId); // already at the top
  if (!posts.length && !query.hasNextPage) return keptId ? null : empty;
  return (
    <div className="space-y-5">
      <Slips posts={posts} {...rest} />
      <div className="py-3 text-center">
        {query.hasNextPage ? (
          <button type="button" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()} className="st-hand st-button">{query.isFetchingNextPage ? "Reading…" : "Older pins"}</button>
        ) : <p className="text-[15px] text-[var(--st-ink-soft)]">That’s everything.</p>}
        {query.isFetchNextPageError ? <p role="alert" className="mt-2 text-sm">Those didn’t load. Try again.</p> : null}
      </div>
    </div>
  );
}
