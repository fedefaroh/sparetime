import { useEffect, useMemo, useRef, useState } from "react";
import Desk from "@/components/sparetime/cards/Desk";
import Table from "@/components/sparetime/cards/Table";
import { RANKS, SUITS, last, nameOf, rankOf } from "@/lib/cards-deck";
import { canDraw, canPass, canPlay, computerEights, drawCard, isEight, nextHand, pass, playCard, suitNow } from "@/lib/cards-eights";
import { eightsLayout } from "@/lib/cards-layout";
import { roomOf } from "@/lib/carriage-room";
import { cardSound, drawSound } from "@/lib/game-sounds";

const SIGNS = ["♠", "♡", "♣", "♢"];
const THINKING = 850; // ms

/** What the computer just did, in words. */
function told(before, after) {
  if (after.pile.length > before.pile.length && after.hands[1].length < before.hands[1].length) {
    const card = last(after.pile);
    return `The computer played the ${nameOf(card)}${isEight(card) && !after.result ? ` and called ${SUITS[after.suit]}` : ""}.`;
  }
  return after.hands[1].length > before.hands[1].length ? "The computer drew a card." : "The computer passed.";
}

/** Crazy Eights against the computer. */
export default function Eights({ plan, place, all: { back, sort }, game, wins, dealing, onKeep, onDeal, onSort, onRules }) {
  const layout = useMemo(() => eightsLayout(game, sort, roomOf(plan)), [game, sort, plan]);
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
    if (card === calling) return setCalling(null);
    if (canPlay(game, card)) return play(card);
    setCalling(null);
    setWrong(`The ${nameOf(card)} doesn’t fit. It needs to be ${need.join(", ")} or an eight.`);
    return false;
  };
  const open = hands[0].some((card) => canPlay(game, card));
  const turn = !mine ? "" : open ? `Your turn: ${need.join(" or ")}.` : canDraw(game) ? `Nothing fits ${follow}. Draw a card.` : `Nothing fits ${follow}. Pass.`;
  const status = calling !== null ? "Which suit comes next?" : result ? said : wrong || [said, turn].filter(Boolean).join(" ") || "The computer is thinking.";
  const won = result?.winner === 0;

  const words = result ? `${result.match ? (won ? "You win the game." : "The computer wins the game.") : result.winner === null ? "A tie." : won ? "You take this one." : "The computer takes this one."} ${result.blocked ? "Nobody could go on. " : ""}${result.points} ${result.points === 1 ? "point" : "points"}.` : status;
  const miss = () => { setCalling(null); setWrong(""); };
  const sorts = { label: plan.wide ? (sort === "suit" ? "By number" : "By suit") : "Sort", name: sort === "suit" ? "Sort by number" : "Sort by suit", onPress: () => onSort(sort === "suit" ? "rank" : "suit") };
  const rules = { label: "Rules", onPress: onRules };
  const keys = calling !== null ? SUITS.map((suit, index) => ({ label: plan.shape === "narrow" ? <i>{SIGNS[index]}</i> : `${SIGNS[index]} ${suit[0].toUpperCase()}${suit.slice(1)}`, name: suit, onPress: () => play(calling, index) }))
    : result ? [{ label: result.match ? "Play again" : "Next hand", ready: true, span: true, onPress: () => { setSaid(""); onDeal(nextHand(game)); } }, null, sorts, rules]
      : [{ label: "Draw", ready: mine && !open && canDraw(game), off: !mine || !canDraw(game), onPress: draw }, { label: "Pass", ready: mine && !open && canPass(game), off: !mine || !canPass(game), onPress: () => { miss(); setSaid(""); onKeep(pass(game)); } }, sorts, rules];

  return (
    <Desk plan={plan} place={place} won={wins} status={words} score={`You ${scores[0]} · Computer ${scores[1]}`} keys={keys}>
      <Table label="Crazy Eights table" layout={layout} back={back} dealing={dealing} picked={calling === null ? [] : [calling]} lifted={[top]} nameFor={nameFor} onPress={onPress} onMiss={miss} dragFor={({ card, pile: from }) => (mine && from === "hand" ? { cards: [card], places: canPlay(game, card) ? ["pile"] : [] } : null)} onDrop={({ card }) => play(card)} />
    </Desk>
  );
}
