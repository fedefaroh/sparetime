import ChessPiece, { PIECE_NAMES } from "@/components/sparetime/chess/ChessPiece";
import { other } from "@/lib/chess-logic";

const spoken = (pieces) => pieces.map((type) => PIECE_NAMES[type]).join(", ") || "nothing";

/** The pieces each side has taken, and by how many points the leader is ahead. */
export default function ChessCaptures({ taken, lead, names }) {
  return (
    <dl className="space-y-1 text-sm">
      {["w", "b"].map((side) => {
        const ahead = side === "w" ? lead : -lead;
        return (
          <div key={side} className="flex min-h-[1.5rem] flex-wrap items-center gap-x-2">
            <dt className="font-semibold">{names[side]}</dt>
            <dd className="flex flex-wrap items-center">
              <span className="sr-only">has taken {spoken(taken[side])}</span>
              {/* The board's own grey, so both colors read in light and dark. */}
              {taken[side].length ? (
                <span className="flex flex-wrap rounded-[var(--st-radius)] bg-[#a0a0a0] px-1">
                  {taken[side].map((type, index) => <ChessPiece key={index} type={type} color={other(side)} className="-mx-0.5 h-6 w-6" />)}
                </span>
              ) : null}
              {ahead > 0 ? <span className="ml-1 tabular-nums"><span aria-hidden="true">+{ahead}</span><span className="sr-only">, {ahead} ahead</span></span> : null}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
