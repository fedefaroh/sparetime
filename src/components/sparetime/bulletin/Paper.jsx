import Drawing from "@/components/sparetime/bulletin/Drawing";
import Leaf from "@/components/sparetime/bulletin/Leaf";
import { Stamp } from "@/components/sparetime/bulletin/Picture";
import { postedWhen } from "@/lib/bulletin";
import { PAGES } from "@/lib/internet-pages";
import { programEntry } from "@/lib/machine";
import { findStation } from "@/lib/radio-stations";

/** What's pinned up with the words, told in a line. It works once the paper is opened. */
function Enclosed({ share }) {
  if (share.kind === "drawing") return <span className="st-pinned-drawing"><Drawing cells={share.text} label={share.id === "pixel-draw" ? "A small drawing." : "A repeating pattern."} /></span>;
  const [from, what] = {
    radio: () => ["Radio", findStation(share.id)?.name],
    note: () => ["From Notes", share.title || share.text],
    article: () => ["From Internet", Object.hasOwn(PAGES, share.id) ? PAGES[share.id].title : null],
    result: () => [programEntry(share.id)?.name, share.title],
  }[share.kind]?.() ?? [];
  return what ? <span className="st-pinned-with"><small>{from}</small><b>{what}</b></span> : null;
}

/** One pin on the board: the whole paper is what you press. The ones you haven't seen have a tag on them. */
export default function Paper({ post, now, fresh, onOpen }) {
  const { author, text, share, paper, postedAt, answers = 0, mine, standing } = post;
  const name = author.name || `@${author.handle}`;
  return (
    <Leaf as="button" type="button" of={post.id} paper={paper} hold={author.hold} fresh={fresh} answers={Math.min(2, answers)} data-fresh={fresh || undefined} onClick={() => onOpen(post.id)} className="st-hand st-pinned">
      {fresh ? <span className="sr-only">New. </span> : null}
      {text ? <span className="st-pinned-words">{text}</span> : null}
      {share ? <Enclosed share={share} /> : null}
      <span className="st-pinned-foot">
        <span><b>{mine ? "You" : name}</b><small>{standing ? "Only you can see this" : postedWhen(postedAt, now)}{answers ? <>, <em>{answers} {answers === 1 ? "answer" : "answers"}</em></> : null}</small></span>
        <Stamp id={author.picture} posted />
      </span>
    </Leaf>
  );
}
