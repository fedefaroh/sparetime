import { useEffect, useMemo, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import Frame from "@/components/sparetime/cards/Frame";
import Setup from "@/components/sparetime/cards/Setup";
import Table from "@/components/sparetime/cards/Table";
import { RANKS, SUITS, last, nameOf, rankOf } from "@/lib/cards-deck";
import { TARGET, canDraw, canPass, canPlay, computerEights, dealEights, drawCard, isEight, nextHand, pass, playCard, suitNow } from "@/lib/cards-eights";
import { eightsLayout } from "@/lib/cards-layout";
import { cardSound, dealSound, drawSound } from "@/lib/game-sounds";

const SIGNS = ["♠", "♡", "♣", "♢"];
const RULES = ["Be the first to run out of cards. Play one that matches the top card’s suit or its number.", "An eight goes on anything, and lets you call the suit that comes next. If nothing fits, draw up to three cards, then pass.", `Whoever goes out scores what the other is still holding: 50 for an eight, 10 for a court card, and the rest at their number. The first to ${TARGET} wins.`];
const THINKING = 850; // ms

/** What the computer just did, in words. */
function told(before, after) {
  if (after.pile.length > before.pile.length && after.hands[1].length < before.hands[1].length) {
    const card = last(after.pile);
    return `The computer played the ${nameOf(card)}${isEight(card) && !after.result ? ` and called ${SUITS[after.suit]}` : ""}.`;
  }
  return after.hands[1].length > before.hands[1].length ? "The computer drew a card." : "The computer passed.";
}

export default function Eights({ all, onKeep }) {
  const game = all.games.eights;
  const [setup, setSetup] = useState(!game);
  const start = (level) => {
    dealSound();
    onKeep(dealEights({ level }));
    setSetup(false);
  };
  if (setup || !game) return <Setup name="Crazy Eights" rules={RULES} record={all.records.eights} level={game?.level} playing={Boolean(game && !game.result?.match)} onStart={start} onCancel={game ? () => setSetup(false) : null} />;
  return <Play game={game} back={all.back} onKeep={onKeep} onSetup={() => setSetup(true)} />;
}

function Play({ game, back, onKeep, onSetup }) {
  const layout = useMemo(() => eightsLayout(game), [game]);
  const [said, setSaid] = useState(""); // what the computer did
  const [wrong, setWrong] = useState(""); // why a card won't go
  const [calling, setCalling] = useState(null); // the eight waiting for a suit
  const { hands, pile, stock, scores, result } = game;
  const mine = game.turn === 0 && !result;

  const latest = useRef(null);
  useEffect(() => {
    latest.current = () => {
      const next = computerEights(game);
      (next.hands[1].length > hands[1].length ? drawSound : cardSound)();
      setSaid(told(game, next));
      onKeep(next);
    };
  });
  const waiting = game.turn === 1 && !result;
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => latest.current(), THINKING);
    return () => clearTimeout(timer);
  }, [waiting, game]);

  const play = (card, suit = null) => {
    if (isEight(card) && suit === null && hands[0].length > 1) return setCalling(card);
    cardSound();
    setSaid("");
    setWrong("");
    setCalling(null);
    return onKeep(playCard(game, card, isEight(card) ? suit ?? 0 : null));
  };
  const draw = () => {
    drawSound();
    setSaid("");
    setWrong("");
    setCalling(null);
    onKeep(drawCard(game));
  };
  const nameFor = ({ card, pile: from }) => {
    if (!mine) return null;
    if (from === "stock") return canDraw(game) && (card === undefined || card === last(stock)) ? "Draw a card" : null;
    return from === "hand" ? nameOf(card) : null;
  };
  const follow = `${SUITS[suitNow(game)]} ${SIGNS[suitNow(game)]}`;
  const top = last(pile);
  const need = [follow, ...(game.suit === null ? [rankOf(top) === 1 ? "an ace" : `a ${RANKS[rankOf(top) - 1]}`] : [])];
  const onPress = ({ card, pile: from }) => {
    if (from === "stock") return draw();
    return canPlay(game, card) ? play(card) : setWrong(`The ${nameOf(card)} doesn’t fit. It needs to be ${need.join(", ")} or an eight.`);
  };
  const open = hands[0].some((card) => canPlay(game, card));
  const turn = !mine ? "" : open ? `Your turn: ${need.join(" or ")}.` : canDraw(game) ? `Nothing fits ${follow}. Draw a card.` : `Nothing fits ${follow}. Pass.`;
  const status = calling !== null ? "Which suit comes next?" : result ? said : wrong || [said, turn].filter(Boolean).join(" ") || "The computer is thinking.";
  const won = result?.winner === 0;

  return (
    <Frame
      status={status}
      score={`You ${scores[0]} · Computer ${scores[1]}`}
      ratio={(layout.wide + 0.4) / (layout.tall + 0.4)}
      rules={RULES}
      table={
        <>
          <Table label="Crazy Eights table" layout={layout} back={back} picked={calling === null ? [] : [calling]} lifted={[top]} nameFor={nameFor} onPress={onPress} dragFor={({ card, pile: from }) => (mine && from === "hand" ? { cards: [card], places: canPlay(game, card) ? ["pile"] : [] } : null)} onDrop={({ card }) => play(card)} />
          {result ? (
            <GameOverlay title={result.match ? (won ? "You win the game." : "The computer wins the game.") : result.winner === null ? "A tie." : won ? "You take this one." : "The computer takes this one."} actions={[{ label: result.match ? "Play again" : "Next hand", onClick: () => { dealSound(); setSaid(""); onKeep(nextHand(game)); } }]}>
              <p className="text-[15px]">{`${result.blocked ? "Nobody could go on. " : ""}${result.points} ${result.points === 1 ? "point" : "points"}. You ${scores[0]}, computer ${scores[1]}.`}</p>
            </GameOverlay>
          ) : null}
        </>
      }
    >
      <div className="flex min-h-[var(--st-touch)] flex-wrap items-center gap-2">
        {calling !== null ? SUITS.map((suit, index) => <button key={suit} type="button" autoFocus={index === 0} onClick={() => play(calling, index)} className="st-hand st-button capitalize">{`${SIGNS[index]} ${suit}`}</button>) : (
          <>
            <button type="button" aria-disabled={!mine || !canDraw(game) || undefined} onClick={() => (mine && canDraw(game) ? draw() : null)} className="st-hand st-button">Draw</button>
            <button type="button" aria-disabled={!mine || !canPass(game) || undefined} onClick={() => { if (mine && canPass(game)) { setSaid(""); setWrong(""); onKeep(pass(game)); } }} className="st-hand st-button">Pass</button>
          </>
        )}
        <button type="button" onClick={calling === null ? onSetup : () => setCalling(null)} className="st-hand st-button st-button-quiet ml-auto">{calling === null ? "New game" : "Not that one"}</button>
      </div>
    </Frame>
  );
}
