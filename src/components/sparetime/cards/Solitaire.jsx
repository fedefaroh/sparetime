import { useEffect, useMemo, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import Frame from "@/components/sparetime/cards/Frame";
import Table from "@/components/sparetime/cards/Table";
import { last, nameOf } from "@/lib/cards-deck";
import { solitaireLayout } from "@/lib/cards-layout";
import { cardSound, dealSound, drawSound } from "@/lib/game-sounds";
import { RULES, canMove, cardsHome, cardsLeft, dealGame, finishMoves, hintFor, isStuck, moveName, placesFor, playMove, tableOf, undo } from "@/lib/solitaire";

const HOW = {
  klondike: ["Bring every suit home, from its ace up to its king. On the table, build down by one, a hollow suit on a solid one or a solid on a hollow. Only a king can start an empty column.", "Drag a card, or press it and then press where it goes. Press a card twice and it finds its own place. Press the deck to turn over more.", "Every deal has been won once before you get it, so there is always a way."],
  freecell: ["Every card is face up from the start, so it’s all thinking. Bring each suit home, from ace to king, and build down on the table, hollow on solid.", "The four cells at the top left hold one card each while you make room. The more empty cells and columns, the longer the run you can move.", "Very nearly every deal can be won."],
  golf: ["Clear the table. Press the last card of any column when it’s one higher or one lower than the card at the bottom, whatever its suit. Nothing goes between a king and an ace.", "When nothing fits, turn over the deck. What’s left at the end is your score, and lower is better.", "Every deal has been cleared once before you get it."],
};
const PLACE = { c: "an empty cell", f: "home", t: "an empty column", w: "the bottom card" };
const FINISH_STEP = 110; // ms

export default function Solitaire({ kind, all, onKeep, onTurn }) {
  const game = all.games[kind];
  const table = useMemo(() => tableOf(kind, game), [kind, game]);
  const layout = useMemo(() => solitaireLayout(kind, table, game.turn), [kind, table, game.turn]);
  const [picked, setPicked] = useState(null); // { from, count }
  const [shown, setShown] = useState(null); // a hint: { cards, places }
  const [said, setSaid] = useState("");
  const [asking, setAsking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const { piles } = table;
  const { won, best } = all.records[kind];
  const isWon = RULES[kind].isWon(table);
  const stuck = useMemo(() => isStuck(kind, table, game.turn), [kind, table, game.turn]);
  const ending = useMemo(() => finishMoves(kind, table), [kind, table]);
  const over = isWon || (kind === "golf" && stuck);

  const clear = (words = "") => {
    setPicked(null);
    setShown(null);
    setSaid(words);
  };
  const play = (move) => {
    const next = playMove(kind, game, move);
    if (next === game) return;
    (move === "draw" ? drawSound : cardSound)();
    clear();
    onKeep(next);
  };
  const deal = (turn = all.turn) => {
    dealSound();
    clear();
    setAsking(false);
    setFinishing(false);
    onKeep(dealGame(kind, { turn: kind === "klondike" ? turn : 1 }));
  };

  const latest = useRef(null);
  useEffect(() => {
    latest.current = () => play(ending[0]);
  });
  useEffect(() => {
    if (!finishing || !ending) return undefined;
    const timer = setTimeout(() => latest.current(), FINISH_STEP);
    return () => clearTimeout(timer);
  }, [finishing, ending]);

  const take = ({ pile, index }) => {
    const count = piles[pile].length - index;
    return RULES[kind].mayTake(table, pile, count) ? { from: pile, count } : null;
  };
  const allowed = picked ? Object.keys(piles).filter((to) => canMove(kind, table, { ...picked, to })) : [];
  const pickedCards = picked ? piles[picked.from].slice(-picked.count) : [];

  const nameFor = (item) => {
    if (over || finishing) return null;
    const { pile, card } = item;
    if (pile === "s") {
      if (card !== undefined) return card === last(piles.s) ? `Turn over the deck, ${piles.s.length} left` : null;
      return kind === "klondike" && piles.w.length ? "Turn the deck back over" : null;
    }
    const where = pile[0] === "t" ? `column ${Number(pile[1]) + 1}` : pile[0] === "c" ? "a cell" : pile[0] === "f" ? "home" : "turned over";
    if (card === undefined) return allowed.includes(pile) ? `Empty, ${where}` : null;
    if (!item.up) return null;
    return take(item) || (allowed.includes(pile) && card === last(piles[pile])) ? `${nameOf(card)}, ${where}` : null;
  };
  const onPress = (item) => {
    const { pile } = item;
    if (pile === "s") return play("draw");
    if (picked && allowed.includes(pile)) return play(moveName({ ...picked, to: pile }));
    const next = take(item);
    if (!next) return clear();
    const [to] = placesFor(kind, table, next.from, next.count);
    if (kind === "golf") return to ? play(moveName({ ...next, to })) : clear(`That has to be one higher or one lower than the ${nameOf(last(piles.w))}.`);
    if (picked?.from === next.from && picked.count === next.count) return to ? play(moveName({ ...next, to })) : clear("There’s nowhere for that yet.");
    setPicked(next);
    setShown(null);
    return setSaid(to ? "" : `The ${nameOf(item.card)} has nowhere to go yet.`);
  };
  const dragFor = (item) => {
    if (!item.up || over || finishing) return null;
    const grip = take(item);
    return grip && { cards: piles[grip.from].slice(-grip.count), places: Object.keys(piles).filter((to) => canMove(kind, table, { ...grip, to })) };
  };

  const hint = () => {
    const found = hintFor(kind, table, game.turn);
    setPicked(null);
    if (!found) return clear("Nothing more can move from here. Undo a little, or deal again.");
    const start = found.sure ? "Try" : "No sure way from here, but you could try";
    if (found.move === "draw") {
      setShown({ cards: piles.s.length ? [last(piles.s)] : [], places: piles.s.length ? [] : ["s"] });
      return setSaid(`${start} turning over the deck.`);
    }
    const [from, rest] = found.move.split(">");
    const [to, many = 1] = rest.split("*");
    const cards = piles[from].slice(-many);
    setShown({ cards, places: [to] });
    const onto = to[0] !== "f" && piles[to].length ? `the ${nameOf(last(piles[to]))}` : PLACE[to[0]];
    return setSaid(`${start} the ${nameOf(cards[0])} ${to[0] === "f" ? "home" : `onto ${onto}`}.`.replace("onto an empty cell", "in an empty cell").replace("onto an empty column", "in an empty column"));
  };

  const left = kind === "golf" ? cardsLeft(table) : 52 - cardsHome(table);
  const status = said || (over ? "" : stuck ? "Nothing more can move. Undo a little, or deal again." : ending ? "The rest is only tidying." : kind === "golf" ? `${left} to clear.` : left === 52 ? "Aces go home first." : `${left} still to come home.`);
  const score = kind === "golf" ? (best === null ? "" : best === 0 ? "Your best: all clear" : `Your best: ${best} left`) : won ? `${won} won` : "";
  const lastMove = last(game.moves);
  const to = lastMove === "draw" ? "w" : lastMove?.split(">")[1].split("*")[0];
  const lifted = to && piles[to] ? piles[to].slice(lastMove === "draw" ? -game.turn : -Number(lastMove.split("*")[1] ?? 1)) : [];
  const ratio = (layout.wide + 0.4) / (layout.tall + 0.4);

  return (
    <Frame
      status={status}
      score={score}
      ratio={ratio}
      rules={HOW[kind]}
      table={
        <>
          <Table label={`${kind === "freecell" ? "FreeCell" : kind === "golf" ? "Golf" : "Klondike"} table`} layout={layout} back={all.back} picked={shown?.cards ?? pickedCards} places={shown?.places ?? allowed} lifted={lifted} nameFor={nameFor} onPress={onPress} dragFor={dragFor} onDrop={(item, place) => play(moveName({ ...take(item), to: place }))} />
          {over && !asking ? (
            <GameOverlay title={isWon ? (kind === "golf" ? "All clear." : "Every card is home.") : `${left} left.`} actions={[{ label: "New deal", onClick: () => deal() }, ...(isWon ? [] : [{ label: "Undo", onClick: () => { clear(); onKeep(undo(game)); } }])]}>
              <p className="text-[15px]">{isWon ? `It took ${game.moves.length} moves.` : best === left ? "That’s your best round so far." : `Your best is ${best}.`}</p>
            </GameOverlay>
          ) : null}
          {asking ? (
            <GameOverlay title="Deal again?" actions={[{ label: "Keep playing", onClick: () => setAsking(false) }, { label: "New deal", onClick: () => deal() }]}>
              <p className="text-[15px]">This game ends here.</p>
            </GameOverlay>
          ) : null}
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-disabled={!game.moves.length || over || finishing || undefined} onClick={() => { if (game.moves.length && !over && !finishing) { cardSound(); clear(); onKeep(undo(game)); } }} className="st-hand st-button">Undo</button>
        <button type="button" aria-disabled={over || finishing || undefined} onClick={() => (over || finishing ? null : hint())} className="st-hand st-button">Hint</button>
        {ending && !over ? <button type="button" aria-disabled={finishing || undefined} onClick={() => setFinishing(true)} className="st-hand st-button st-button-primary">Finish</button> : null}
        <button type="button" onClick={() => (game.moves.length && !over ? setAsking(true) : deal())} className="st-hand st-button">New deal</button>
        {kind === "klondike" ? (
          <div role="group" aria-label="Cards to turn over" className="ml-auto flex items-center gap-2">
            <span className="text-sm text-[var(--st-ink-soft)]">Turn over</span>
            {[1, 3].map((turn) => (
              <button key={turn} type="button" aria-pressed={all.turn === turn} aria-label={turn === 1 ? "One at a time" : "Three at a time"} onClick={() => { if (all.turn === turn) return; onTurn(turn); if (game.moves.length && game.turn !== turn) clear(`${turn === 1 ? "One" : "Three"} at a time, from your next deal.`); }} className={`st-hand st-button ${all.turn === turn ? "st-on" : ""}`}>{turn}</button>
            ))}
          </div>
        ) : null}
      </div>
    </Frame>
  );
}
