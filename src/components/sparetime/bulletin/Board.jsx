import Noticeboard from "@/components/sparetime/bulletin/Noticeboard";
import Posts from "@/components/sparetime/bulletin/Posts";
import { useBoard } from "@/hooks/useBulletin";
import { dayOf, newSince } from "@/lib/bulletin";

/** The board itself: how it looks from here at this hour, what is new, and every post. */
export default function Board({ alone, lastVisit, now, onPerson, onWrite, onDelete, onPin }) {
  const query = useBoard();
  const posts = query.data?.pages.flatMap((page) => page.posts) ?? [];
  const fresh = newSince(posts, lastVisit);
  const news = () => {
    if (!query.data) return "";
    if (!lastVisit) return alone ? "Welcome. The board is yours." : "Welcome. This is everyone’s board.";
    if (fresh) return `${fresh}${query.hasNextPage && fresh === posts.length ? " or more" : ""} new since ${dayOf(lastVisit, now)}.`;
    return alone ? "" : `Nothing new since ${dayOf(lastVisit, now)}.`; // the masthead has already said when
  };
  const empty = (
    <div className="space-y-3 py-6 text-center">
      <p className="text-[16px]">{alone ? "Nothing is pinned up yet." : "Nobody has pinned anything up yet."}</p>
      <button type="button" onClick={onWrite} className="st-hand st-button st-button-primary">Write the first post</button>
    </div>
  );
  return (
    <section aria-label="Board" className="space-y-5">
      <div className="space-y-2">
        <Noticeboard now={now} papers={Math.min(10, posts.length)} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-[15px]">{news()}</p>
          {alone ? null : <button type="button" disabled={query.isFetching} onClick={() => query.refetch()} className="st-hand st-button st-button-quiet">{query.isRefetching ? "Checking…" : "Check again"}</button>}
        </div>
      </div>
      <Posts query={query} lastVisit={lastVisit} now={now} empty={empty} onPerson={onPerson} onDelete={onDelete} onPin={onPin} />
    </section>
  );
}
