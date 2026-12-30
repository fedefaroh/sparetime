import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Game from "@/components/sparetime/dice/Game";
import Lid from "@/components/sparetime/dice/Lid";
import Roll from "@/components/sparetime/dice/Roll";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { GAMES, GAMES_KEY, parseGames, playersIn, startGame } from "@/lib/dice-games";
import { DICE_KEY, parseDice } from "@/lib/dice-logic";
import { TABS, drawLookout, planLookout } from "@/lib/lookout-room";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};
const NAMES = { roll: "Roll", ...GAMES }, SHORT = { point: "Point", box: "Box", five: "Five" };

/**
 * Dice: the picnic table at the lookout, with a well to throw them into, and four small games played on it. It opens ready
 * to roll. The rules are in dice-games.js, how dice move in dice-table.js, and where everything lies in lookout-room.js.
 * The server can't know what is saved, so the table is laid on the device.
 */
export default function DiceProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <Dice /> : <div className="st-room-stage" />;
}

function Dice() {
  const closeProgram = useCloseProgram();
  const [id, setId] = useState("roll");
  const [state, setState] = useState(() => parseDice(readStoredString(DICE_KEY)));
  const [all, setAll] = useState(() => parseGames(readStoredString(GAMES_KEY)));
  const [saved, setSaved] = useState(true);
  const [choosing, setChoosing] = useState(false);
  const rootRef = useRef(null), moved = useRef(null);
  const keep = (key, set) => (next) => {
    set(next);
    setSaved(writeStoredString(key, JSON.stringify(next)));
  };
  const changeGames = keep(GAMES_KEY, setAll);
  const game = id === "roll" ? null : all.playing[id], lid = id !== "roll" && (choosing || !game), players = game ? playersIn(game) : 1;
  const planOf = useCallback((w, h) => planLookout(w, h, { id, players, lid }), [id, players, lid]);

  // The lid takes the focus when it's laid down, and the main key when it's lifted.
  useEffect(() => {
    if (!moved.current) return;
    rootRef.current?.querySelector(moved.current)?.focus({ preventScroll: true });
    moved.current = null;
  }, [lid, choosing]);
  const choose = (open) => { moved.current = open ? "[data-lid]" : "[data-main]"; setChoosing(open); };

  return (
    <Room programId="dice" title="Dice" planOf={planOf} draw={drawLookout} foot={false} onStep={() => (lid && game ? () => choose(false) : null)} onClose={closeProgram}>
      {({ plan, place, part }) => (
        <div ref={rootRef} className="st-vera st-dice" data-shape={plan.shape}>
          {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
          <nav aria-label="Dice">
            {TABS.map((one, i) => (
              <div key={one} className="st-bench-keys" data-fill style={place(plan.tabs[i])}>
                <button type="button" aria-current={id === one ? "page" : undefined} aria-label={NAMES[one]} onClick={() => { setChoosing(false); setId(one); }} className="st-hand st-button">{plan.wide ? NAMES[one] : SHORT[one] ?? NAMES[one]}</button>
              </div>
            ))}
          </nav>
          {id === "roll" ? <Roll plan={plan} part={part} place={place} state={state} onChange={keep(DICE_KEY, setState)} />
            : lid ? <Lid key={id} plan={plan} place={place} id={id} name={GAMES[id]} record={all.records[id]} last={game?.who} playing={Boolean(game && !game.over)} onStart={(who) => { changeGames(startGame(all, id, who)); choose(false); }} onCancel={game ? () => choose(false) : undefined} />
            : <Game key={id} plan={plan} part={part} place={place} id={id} all={all} game={game} onChange={changeGames} onChoose={() => choose(true)} />}
          {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
        </div>
      )}
    </Room>
  );
}
