import Cut from "@/components/sparetime/home/Cut";
import { PIECE_NAMES } from "@/components/sparetime/chess/names";
import { useMen } from "@/hooks/useMen";
import { other } from "@/lib/chess-logic";
import { SMALL } from "@/lib/hearth-room";

/** What each side has taken, stood on the mantelpiece, with whose they are and how far ahead they are cut in the beam. */
export default function Mantel({ plan, place, taken, lead, names }) {
  const man = useMen(SMALL, plan.scale);
  return ["w", "b"].map((side, i) => {
    const box = plan.taken[side], many = taken[side].length, step = Math.min(13, (box.w - SMALL) / Math.max(1, many - 1)), ahead = side === "w" ? lead : -lead;
    return (
      <div key={side}>
        <div role="img" aria-label={`${names[side]}: taken ${taken[side].map((type) => PIECE_NAMES[type]).join(", ") || "nothing"}${ahead > 0 ? `. ${ahead} ahead` : ""}`} style={place(box)}>
          {taken[side].map((type, at) => <span key={at} className="st-hearth-taken" style={{ ...man(type, other(side)), left: at * step * plan.scale }} />)}
        </div>
        {plan.names ? <p aria-hidden="true" className="st-hearth-name" style={place(plan.names[i])}><Cut>{names[side]}</Cut>{ahead > 0 ? <Cut>{`${ahead} up`}</Cut> : null}</p> : null}
      </div>
    );
  });
}
