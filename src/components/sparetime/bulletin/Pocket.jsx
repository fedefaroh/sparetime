import { useCallback, useContext, useMemo, useState } from "react";
import Drawn, { Hour } from "@/components/sparetime/bulletin/Drawn";
import Leaf, { Strip } from "@/components/sparetime/bulletin/Leaf";
import { Stamp } from "@/components/sparetime/bulletin/Picture";
import Trouble from "@/components/sparetime/bulletin/Trouble";
import { usePocket } from "@/hooks/useBulletin";
import { postedWhen } from "@/lib/bulletin";
import { drawLabel, drawLining, drawPocketFront } from "@/lib/bulletin-paper";
import { pieceUrl } from "@/lib/piece";

const SHARED = { drawing: "A drawing", note: "A note", radio: "A station", article: "Something to read", result: "How a game went" };

/** The pins someone keeps for themselves, tucked into a coat pocket with their tops showing. Nobody else can see them, or that they are kept. */
export default function Pocket({ joinedAt, now, onOpen, onPocket }) {
  const query = usePocket(joinedAt), part = useContext(Hour);
  const [failed, setFailed] = useState(false);
  const lining = useMemo(() => pieceUrl(drawLining(part)), [part]);
  const front = useCallback((w, h) => drawPocketFront(w, h, part), [part]);
  if (query.isPending) return <Strip role="status">Turning it out…</Strip>;
  if (query.isError && !query.data) return <Leaf className="st-big-leaf"><Trouble busy={query.isFetching} onRetry={() => query.refetch()} /></Leaf>;
  const kept = query.data;
  const takeOut = (id) => { setFailed(false); onPocket(id, false).catch(() => setFailed(true)); };
  return (
    <section aria-labelledby="pocket-title" className="st-pocket st-fill" style={{ "--lining": lining }}>
      {failed ? <Strip role="alert">That didn’t come out. Try again.</Strip> : null}
      <ul aria-label="What’s in it">
        {kept.map((post) => {
          const name = post.mine ? "You" : post.author.name || `@${post.author.handle}`;
          return (
            <Leaf as="li" key={post.id} of={post.id} paper={post.paper} loose>
              <button type="button" onClick={() => onOpen(post.id)} className="st-hand st-pocket-pin">
                <Stamp id={post.author.picture} posted />
                <span><b>{name}</b><small>{postedWhen(post.postedAt, now)}</small><span>{post.text || SHARED[post.share?.kind]}</span></span>
              </button>
              <button type="button" aria-label={`Take out ${name}’s pin`} onClick={() => takeOut(post.id)} className="st-hand st-post-do">Take out</button>
            </Leaf>
          );
        })}
      </ul>
      <div className="st-pocket-front">
        <Drawn draw={front} />
        <div className="st-pocket-label">
          <Drawn draw={drawLabel} />
          <h3 id="pocket-title">Your pocket</h3>
          <p>{kept.length ? "Only you can see what’s in here." : "Nothing in it yet. Open a pin you like and press Pocket."}</p>
        </div>
      </div>
    </section>
  );
}
