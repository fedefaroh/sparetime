import { Fragment } from "react";
import Post from "@/components/sparetime/bulletin/Post";
import { dayHeading, dayOf, seenFrom, startsDay } from "@/lib/bulletin";

/** Pins day by day, with a line where you left off when `lastVisit` is given. */
export default function Slips({ posts, now, lastVisit = 0, ...actions }) {
  const line = seenFrom(posts, lastVisit);
  return posts.map((post, index) => (
    <Fragment key={post.id}>
      {index === line ? <p className="border border-dashed border-[var(--st-border-strong)] bg-[var(--st-surface)] py-2 text-center text-sm">You were here {dayOf(lastVisit, now)}. Below is what you’ve seen.</p> : null}
      {startsDay(posts, index) ? <h3 className="pt-1 text-center"><span className="st-datestamp">{dayHeading(post.postedAt, now)}</span></h3> : null}
      <Post post={post} now={now} {...actions} />
    </Fragment>
  ));
}
