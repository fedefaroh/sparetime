import Board from "@/components/sparetime/sportsground/Board";
import StillPlace from "@/components/sparetime/sportsground/StillPlace";
import { useEscape } from "@/components/sparetime/sportsground/useYard";
import { CHAPTERS, EXTRA_TIME } from "@/lib/penalties-chapters";
import { isDone, lockedBy, recordLine } from "@/lib/penalties-records";

/** The back wall, and on the board beside it the seven places in order, then extra time. Each opens when the one before it is finished. */
export default function ChapterList({ records, onChoose, onLeave }) {
  useEscape(onLeave);
  const next = CHAPTERS.find(({ id }) => !isDone(records, id));
  const row = (id, name, about) => {
    const before = lockedBy(records, id);
    return (
      <li key={id}>
        <button type="button" disabled={Boolean(before)} onClick={() => onChoose(id)} data-now={next?.id === id ? "true" : undefined} className="st-hand">
          <b>{name}</b>
          {before ? null : <i>{next?.id === id ? "Next" : recordLine(records, id)}</i>}
          <span>{before ? `Finish ${before.name.replace("The", "the")} to open` : about}</span>
        </button>
      </li>
    );
  };
  return (
    <div className="st-sport-match">
      <StillPlace id="penalties" />
      <Board title="One ball, seven places" actions={[{ label: "Back up the hill", onClick: onLeave }]} quiet className="st-sport-chapters">
        <ol>
          {CHAPTERS.map(({ id, name, before }, index) => row(id, `${index + 1}. ${name}`, before))}
          {row(EXTRA_TIME, "Extra time", "Keep scoring. Three misses and it's over.")}
        </ol>
      </Board>
    </div>
  );
}
