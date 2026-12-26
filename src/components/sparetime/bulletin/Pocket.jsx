import Post from "@/components/sparetime/bulletin/Post";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { usePocket } from "@/hooks/useBulletin";

/** The pins someone keeps for themselves. Nobody else can see them, or that they are kept. */
export default function Pocket({ joinedAt, now, ...actions }) {
  const query = usePocket(joinedAt);
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Turning it out…</p>;
  if (query.isError && !query.data) return <Trouble busy={query.isFetching} onRetry={() => query.refetch()} />;
  return (
    <section aria-labelledby="pocket-title" className="space-y-5">
      <div>
        <h3 id="pocket-title" className="font-display text-[1.375rem] leading-tight">Your pocket</h3>
        <p className="mt-1 text-[15px] leading-snug text-[var(--st-ink-soft)]">Pins worth keeping. Only you can see what’s in here, and nobody is told.</p>
      </div>
      {query.data.length
        ? query.data.map((post) => <Post key={post.id} post={post} now={now} dated {...actions} />)
        : <p className="py-6 text-center text-[15px]">Nothing in it yet. Every pin has a “Pocket” under it.</p>}
    </section>
  );
}
