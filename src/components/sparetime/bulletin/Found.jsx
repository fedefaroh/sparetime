import Slips from "@/components/sparetime/bulletin/Slips";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { useFind } from "@/hooks/useBulletin";

/** Every pin with these words in it. */
export default function Found({ joinedAt, words, now, ...actions }) {
  const query = useFind(joinedAt, words);
  if (query.isPending) return <p role="status" className="py-6 text-center text-[15px] text-[var(--st-ink-soft)]">Looking…</p>;
  if (query.isError && !query.data) return <Trouble busy={query.isFetching} onRetry={() => query.refetch()} />;
  const { data } = query;
  return (
    <section aria-label="Found" className="space-y-5">
      <p role="status" className="text-[16px]">{data.length ? `${data.length} ${data.length === 1 ? "pin" : "pins"} with “${words}”.` : `Nothing on the board says “${words}”.`}</p>
      <Slips posts={data} now={now} {...actions} />
    </section>
  );
}
