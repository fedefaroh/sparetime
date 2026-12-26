import Posts from "@/components/sparetime/bulletin/Posts";
import { useBoard } from "@/hooks/useBulletin";
import { dayOf, newSince } from "@/lib/bulletin";

/** Everyone's posts, and how many are new since the last visit. */
export default function Board({ alone, lastVisit, now, onPerson, onDelete }) {
  const query = useBoard();
  const pages = query.data?.pages;
  const fresh = pages ? newSince(pages.flatMap(({ posts }) => posts), lastVisit) : 0;
  return (
    <section aria-label="Board">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--st-line)] pb-3">
        <p role="status" className="text-[15px]">
          {!pages ? "" : !lastVisit ? alone ? "Welcome." : "Welcome. This is everyone’s board." : !fresh && alone ? `Last here ${dayOf(lastVisit, now)}.` : fresh ? `${fresh}${query.hasNextPage && fresh === pages.flatMap(({ posts }) => posts).length ? " or more" : ""} new since ${dayOf(lastVisit, now)}.` : `Nothing new since ${dayOf(lastVisit, now)}.`}
        </p>
        {alone ? null : <button type="button" disabled={query.isFetching} onClick={() => query.refetch()} className="st-hand st-button st-button-quiet">{query.isRefetching ? "Checking…" : "Check again"}</button>}
      </div>
      <Posts query={query} lastVisit={lastVisit} now={now} empty={alone ? "Nothing here yet. Write the first post." : "Nobody has posted yet. You could be first."} onPerson={onPerson} onDelete={onDelete} />
    </section>
  );
}
