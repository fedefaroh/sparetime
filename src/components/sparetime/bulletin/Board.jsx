import Hung from "@/components/sparetime/bulletin/Hung";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import Paper from "@/components/sparetime/bulletin/Paper";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import Welcome from "@/components/sparetime/bulletin/Welcome";
import { useBoard } from "@/hooks/useBulletin";
import { dayOf, newSince } from "@/lib/bulletin";
import { dayPart } from "@/lib/day-part";

const GOODBYE = { morning: "Have a good morning.", day: "The day’s still yours.", evening: "Enjoy your evening.", night: "Good night." };
const postsOf = (query) => query.data?.pages.flatMap((page) => page.posts) ?? [];

/** What's new, on the board's top rail, and a way to look again. Nothing on the board changes until it's pressed. */
export function News({ joinedAt, following, lastVisit, now, again }) {
  const query = useBoard(joinedAt, following), posts = postsOf(query), fresh = newSince(posts, lastVisit);
  const then = lastVisit ? (dayOf(lastVisit, now) === "today" ? "earlier today" : dayOf(lastVisit, now)) : "";
  const says = !query.data ? "" : !lastVisit ? (again ? "Welcome to the board" : "Welcome") : !again ? (fresh ? `${fresh} new` : "Nothing new") : fresh ? `${fresh}${query.hasNextPage && fresh === posts.length ? " or more" : ""} new since ${then}` : `Nothing new since ${then}`;
  return (
    <>
      <p role="status">{says}</p>
      {again ? <button type="button" disabled={query.isFetching} onClick={() => query.refetch()} className="st-hand">{query.isRefetching ? "Checking…" : "Check again"}</button> : null}
    </>
  );
}

/** The board itself: every pin on its own paper, newest first, from everyone or from those you follow. */
export default function Board({ joinedAt, following, lastVisit, now, settled, followsAny, onWrite, onPeople, onPage, onOpen, again, children }) {
  const query = useBoard(joinedAt, following), posts = postsOf(query);
  if (query.isPending) return <Strip role="status">Reading the board…</Strip>;
  if (query.isError && !query.data) return <Leaf className="st-big-leaf"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></Leaf>;
  return (
    <section aria-label={following ? "Following" : "Everyone"}>
      {!posts.length && !query.hasNextPage ? (
        <Leaf of="nothing" className="st-big-leaf">
          <p>{following ? "Pins from people you follow go here, with your own." : "Nothing is pinned up yet."}</p>
          <button type="button" onClick={following ? onPeople : onWrite} className="st-hand st-button st-button-primary self-start">{following ? "Find someone to follow" : "Put up the first pin"}</button>
        </Leaf>
      ) : (
        <Hung>
          {following ? null : <Welcome key="welcome" settled={settled} following={followsAny} pinned={posts.some(({ mine }) => mine)} onPage={onPage} onPeople={onPeople} onWrite={onWrite} />}
          {posts.map((post) => <Paper key={post.id} post={post} now={now} fresh={Boolean(lastVisit) && post.postedAt > lastVisit && !post.mine} onOpen={onOpen} />)}
        </Hung>
      )}
      <div className="st-cork-end">
        {query.hasNextPage
          ? <button type="button" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()} className="st-hand st-button">{query.isFetchingNextPage ? "Reading…" : "Older pins"}</button>
          : posts.length ? <Strip>That’s everything. {GOODBYE[dayPart(new Date(now))]}</Strip> : null}
        {again ? <button type="button" disabled={query.isFetching} onClick={() => query.refetch()} className="st-hand st-button">{query.isRefetching ? "Checking…" : "Check again"}</button> : null}
        {query.isFetchNextPageError ? <Strip role="alert">Those didn’t load. Try again.</Strip> : null}
      </div>
      {children}
    </section>
  );
}
