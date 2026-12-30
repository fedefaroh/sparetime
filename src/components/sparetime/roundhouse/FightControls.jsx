import { useEffect, useRef } from "react";
import Girder from "@/components/sparetime/roundhouse/Girder";
import { findFighter } from "@/lib/roundhouse-engine";

const Cap = ({ children }) => <kbd className="st-cap">{children}</kbd>;
// What each plate does: [action, word, the key's name, its code]. The two halves sit under the two halves of the beam at the top.
const MOVES = [["up", "Jump", "↑", "ArrowUp"], ["down", "Block", "↓", "ArrowDown"], ["left", "Left", "←", "ArrowLeft"], ["right", "Right", "→", "ArrowRight"]];
const hits = (id, keys) => ["Strike", "Throw", findFighter(id).special.name].map((word, i) => [["strike", "throw", "special"][i], word, keys[i], `Key${keys[i]}`]);

/**
 * The strip along the foot of a fight: what each hand can do. On a phone they're the buttons; on a keyboard each says its key and goes down with it.
 * `ready` is whether each fighter's special can be used.
 */
export default function FightControls({ game, disabled, fighter, opponent, friend, touching, ready }) {
  const boxRef = useRef(null);
  useEffect(() => {
    const press = (down) => (event) => {
      const plate = boxRef.current?.querySelector(`[data-key="${event.code}"]`);
      if (!plate) return;
      if (down) plate.dataset.down = "true";
      else delete plate.dataset.down;
    };
    const [down, up] = [press(true), press(false)];
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
    };
  }, []);
  const plate = (side) => ([action, word, cap, code]) => (
    <button
      key={action} type="button" tabIndex={-1} disabled={disabled} data-key={touching ? undefined : code} data-does={action} data-on={action === "special" && ready[side] ? "true" : undefined} className="st-fuse st-ring-pad"
      onPointerDown={(event) => {
        event.preventDefault();
        game.hold(action, event.pointerId, side);
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerUp={(event) => game.letGo(event.pointerId)}
      onPointerCancel={(event) => game.letGo(event.pointerId)}
      onLostPointerCapture={(event) => game.letGo(event.pointerId)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {touching ? null : <Cap>{cap}</Cap>}<span>{word}</span>
    </button>
  );
  const moving = (keys) => <div className="st-well st-ring-moving"><Cap>{keys}</Cap>Move</div>;
  return (
    <div ref={boxRef} className="contents">
      <Girder className="st-ring-pads">
        {friend && !touching ? (
          <>
            <div className="st-ring-half st-ring-four">{moving("WASD")}{hits(fighter, ["F", "G", "H"]).map(plate(0))}</div>
            <div className="st-ring-half st-ring-four">{hits(opponent, ["I", "O", "P"]).map(plate(1))}{moving("Arrows")}</div>
          </>
        ) : (
          <>
            <div className="st-ring-half st-ring-four">{MOVES.map(plate(0))}</div>
            <div className="st-ring-half st-ring-three">{hits(fighter, ["A", "S", "D"]).map(plate(0))}</div>
          </>
        )}
      </Girder>
    </div>
  );
}
