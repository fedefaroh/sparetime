import Noticeboard from "@/components/sparetime/bulletin/Noticeboard";
import Posts from "@/components/sparetime/bulletin/Posts";
import { useBoard } from "@/hooks/useBulletin";
import Welcome from "@/components/sparetime/bulletin/Welcome";
import { dayOf, newSince } from "@/lib/bulletin";

/** The board itself: how it looks from here at this hour, what is new, and every pin, from everyone or those you follow. */
export default function Board({ joinedAt, following, lastVisit, now, settled, followsAny, onFollowing, onWrite, onPeople, onPage, ...actions }) {
  const query = useBoard(joinedAt, following);
  const posts = query.data?.pages.flatMap((page) => page.posts) ?? [];
  const fresh = newSince(posts, lastVisit);
  const news = () => {
    if (!query.data) return "";
    if (!lastVisit) return "Welcome to the board.";
    const then = dayOf(lastVisit, now) === "today" ? "earlier today" : dayOf(lastVisit, now);
    return fresh ? `${fresh}${query.hasNextPage && fresh === posts.length ? " or more" : ""} new since ${then}.` : `Nothing new since ${then}.`;
  };
  const empty = (
    <div className="space-y-3 py-6 text-center">
      <p className="text-[16px]">{following ? "Pins from people you follow go here, with your own." : "Nothing is pinned up yet."}</p>
      {following
        ? <button type="button" onClick={onPeople} className="st-hand st-button st-button-primary">Find someone to follow</button>
        : <button type="button" onClick={onWrite} className="st-hand st-button st-button-primary">Put up the first pin</button>}
    </div>
  );
  return (
    <section aria-label={following ? "Following" : "Everyone"} className="space-y-5">
      <div className="space-y-3">
        <Noticeboard now={now} papers={Math.min(10, posts.length)} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Whose pins" className="flex gap-2">
            {[false, true].map((one) => <button key={String(one)} type="button" aria-pressed={following === one} onClick={() => onFollowing(one)} className={`st-hand st-button st-button-quiet ${following === one ? "st-on" : ""}`}>{one ? "Following" : "Everyone"}</button>)}
          </div>
          <button type="button" disabled={query.isFetching} onClick={() => query.refetch()} className="st-hand st-button st-button-quiet">{query.isRefetching ? "Checking…" : "Check again"}</button>
        </div>
        <p role="status" className="text-[15px]">{news()}</p>
      </div>
      {following || !query.data ? null : <Welcome settled={settled} following={followsAny} pinned={posts.some(({ mine }) => mine)} onPage={onPage} onPeople={onPeople} onWrite={onWrite} />}
      <Posts query={query} lastVisit={lastVisit} now={now} empty={empty} {...actions} />
    </section>
  );
}
