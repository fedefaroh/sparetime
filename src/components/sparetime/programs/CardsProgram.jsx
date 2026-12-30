import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Case from "@/components/sparetime/cards/Case";
import Deck from "@/components/sparetime/cards/Deck";
import Eights from "@/components/sparetime/cards/Eights";
import Outside from "@/components/sparetime/cards/Outside";
import Rummy from "@/components/sparetime/cards/Rummy";
import Solitaire from "@/components/sparetime/cards/Solitaire";
import RadioDock from "@/components/sparetime/RadioDock";
import Room from "@/components/sparetime/room/Room";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { dealEights } from "@/lib/cards-eights";
import { dealRummy } from "@/lib/cards-rummy";
import { CARDS_KEY, GAMES, isUnderWay, keepGame, parseCards, readyFor } from "@/lib/cards-saved";
import { TABS, drawCarriage, planCarriage } from "@/lib/carriage-room";
import { dealSound } from "@/lib/game-sounds";
import { dealGame, isSolitaire } from "@/lib/solitaire";
import { readStoredString, writeStoredString } from "@/lib/storage";

const never = () => () => {};
const NAMES = { ...GAMES, deck: "The deck" }, SHORT = { eights: "Eights", deck: "Deck" };
const DEAL = 1250; // ms until the last card is down

/**
 * Cards: one deck, on a table by the window of a train on the valley line, for three kinds of solitaire and two games
 * against the computer. The rules are in solitaire.js, cards-eights.js and cards-rummy.js, where cards lie in cards-layout.js,
 * and the carriage in carriage-room.js. The server can't know what is saved, so the table is laid on the device.
 */
export default function CardsProgram() {
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return onDevice ? <Cards /> : <div className="st-room-stage" />;
}

function Cards() {
  const closeProgram = useCloseProgram();
  const { reduceMotion } = useSparetime();
  const [all, setAll] = useState(() => {
    const saved = parseCards(readStoredString(CARDS_KEY));
    return readyFor(saved, saved.view);
  });
  const [id, setId] = useState(all.view);
  const [saved, setSaved] = useState(true);
  const [open, setOpen] = useState(false); // the case, to read the rules or choose how to play
  const [dealing, setDealing] = useState(false);
  const rootRef = useRef(null), moved = useRef(null);
  const game = all.games[id] ?? null, isDeck = id === "deck", lid = !isDeck && (open || !game);
  const planOf = useCallback((w, h) => planCarriage(w, h, { id, lid }), [id, lid]);

  useEffect(() => {
    if (!dealing) return undefined;
    const timer = setTimeout(() => setDealing(false), DEAL);
    return () => clearTimeout(timer);
  }, [dealing]);
  // The case takes the focus when it's opened, and the first key when it's shut.
  useEffect(() => {
    if (!moved.current) return;
    rootRef.current?.querySelector(moved.current)?.focus({ preventScroll: true });
    moved.current = null;
  }, [lid]);

  const change = (next) => {
    setAll(next);
    setSaved(writeStoredString(CARDS_KEY, JSON.stringify(next)));
  };
  const keep = (next) => change(keepGame(all, id, next));
  const deal = (next) => {
    dealSound();
    setDealing(true);
    keep(next);
  };
  const again = () => deal(dealGame(id, { turn: id === "klondike" ? all.turn : 1 }));
  const look = (at) => { moved.current = at ? "[data-lid]" : "[data-main]"; setOpen(at); };
  const go = (next) => {
    setOpen(false);
    setDealing(false);
    setId(next);
    if (next !== "deck") change(readyFor({ ...all, view: next }, next));
  };
  // With nothing played yet, turning over one or three deals again at once.
  const setTurn = (turn) => {
    const next = { ...all, turn };
    change(all.games.klondike?.moves.length ? next : readyFor({ ...next, games: { ...next.games, klondike: null } }, "klondike"));
  };
  const start = (level) => {
    if (isSolitaire(id)) again();
    else deal((id === "eights" ? dealEights : dealRummy)({ level }));
    look(false);
  };

  const Versus = id === "eights" ? Eights : Rummy;
  return (
    <Room programId="cards" title="Cards" planOf={planOf} draw={drawCarriage} foot={false} onStep={() => (lid && game ? () => look(false) : null)} onClose={closeProgram}>
      {({ plan, place, part }) => {
        const seat = { plan, place, all, dealing, wins: Object.values(all.records).reduce((sum, { won }) => sum + won, 0), onKeep: keep, onRules: () => look(true) };
        return (
          <div ref={rootRef} className="st-vera st-cards-app" data-shape={plan.shape} data-game={id}>
            {plan.docks ? <div className="st-notes-desk-docks" style={place(plan.docks)}><RadioDock /></div> : null}
            <nav aria-label="Cards">
              {TABS.map((one, i) => (
                <div key={one} className="st-bench-keys" data-fill style={place(plan.tabs[i])}>
                  <button type="button" aria-current={id === one ? "page" : undefined} aria-label={NAMES[one]} onClick={() => go(one)} className="st-hand st-button">{plan.wide ? NAMES[one] : SHORT[one] ?? NAMES[one]}</button>
                </div>
              ))}
            </nav>
            {plan.view ? <Outside key={`${plan.view.w} ${plan.view.h}`} plan={plan} place={place} part={part} still={reduceMotion} /> : null}
            {isDeck ? <Deck plan={plan} place={place} back={all.back} onBack={(back) => change({ ...all, back })} />
              : lid ? <Case key={id} plan={plan} place={place} id={id} record={all.records[id]} level={game?.level} turn={all.turn} playing={isUnderWay(id, game)} onTurn={setTurn} onStart={start} onCancel={game ? () => look(false) : null} />
              : isSolitaire(id) ? <Solitaire key={id} {...seat} kind={id} onDeal={again} />
              : <Versus key={id} {...seat} game={game} onDeal={deal} onSort={(sort) => change({ ...all, sort })} />}
            {saved ? null : <p role="alert" className="st-vera-unsaved">This device isn’t saving, so this lasts only until you leave.</p>}
          </div>
        );
      }}
    </Room>
  );
}
