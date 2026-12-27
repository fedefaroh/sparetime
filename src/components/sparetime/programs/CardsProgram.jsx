import { useRef, useState, useSyncExternalStore } from "react";
import Deck from "@/components/sparetime/cards/Deck";
import Eights from "@/components/sparetime/cards/Eights";
import Rummy from "@/components/sparetime/cards/Rummy";
import Solitaire from "@/components/sparetime/cards/Solitaire";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { CARDS_KEY, GAMES, keepGame, parseCards, readyFor } from "@/lib/cards-saved";
import { isSolitaire } from "@/lib/solitaire";
import { readStoredString, writeStoredString } from "@/lib/storage";

const VIEWS = [...Object.entries(GAMES), ["deck", "The deck"]];
const never = () => () => {};

/**
 * Cards: one deck and one table, for three kinds of solitaire and two games against the computer.
 * The rules are in solitaire.js, cards-eights.js and cards-rummy.js. The server can't know what
 * is saved, so the window fills in on the device.
 */
export default function CardsProgram() {
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);
  const onDevice = useSyncExternalStore(never, () => true, () => false);
  return (
    <ProgramWindow title="Cards" bodyRef={bodyRef} onClose={closeProgram} desktopWidth="56rem">
      {onDevice ? <Cards bodyRef={bodyRef} /> : <div />}
    </ProgramWindow>
  );
}

function Cards({ bodyRef }) {
  const [all, setAll] = useState(() => {
    const saved = parseCards(readStoredString(CARDS_KEY));
    return readyFor(saved, saved.view);
  });
  const [view, setView] = useState(all.view);
  const [saved, setSaved] = useState(true);
  const change = (next) => {
    setAll(next);
    setSaved(writeStoredString(CARDS_KEY, JSON.stringify(next)));
  };
  const keep = (game) => change(keepGame(all, view, game));
  const go = (id) => {
    setView(id);
    bodyRef.current?.scrollTo({ top: 0 });
    if (id !== "deck") change(readyFor({ ...all, view: id }, id));
  };
  // With nothing played yet, turning over one or three deals again at once.
  const setTurn = (turn) => {
    const next = { ...all, turn };
    change(all.games.klondike.moves.length ? next : readyFor({ ...next, games: { ...next.games, klondike: null } }, "klondike"));
  };

  return (
    <div className="st-cards-app mx-auto w-full max-w-[52rem] space-y-4">
      <nav aria-label="Cards" className="flex flex-wrap gap-x-5 border-b border-[var(--st-line)]">
        {VIEWS.map(([id, name]) => (
          <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => go(id)} className="st-hand st-view-tab">{name}</button>
        ))}
      </nav>
      {saved ? null : <p role="status" className="text-[15px]">This device isn’t saving, so this lasts only until you leave.</p>}
      {isSolitaire(view) ? <Solitaire key={view} kind={view} all={all} onKeep={keep} onTurn={setTurn} /> : null}
      {view === "eights" ? <Eights all={all} onKeep={keep} /> : null}
      {view === "rummy" ? <Rummy all={all} onKeep={keep} onSort={(sort) => change({ ...all, sort })} /> : null}
      {view === "deck" ? <Deck back={all.back} onBack={(back) => change({ ...all, back })} /> : null}
    </div>
  );
}
