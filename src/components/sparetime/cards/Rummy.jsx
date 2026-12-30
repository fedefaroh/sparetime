import { useEffect, useMemo, useRef, useState } from "react";
import Desk from "@/components/sparetime/cards/Desk";
import Table from "@/components/sparetime/cards/Table";
import { last, nameOf } from "@/lib/cards-deck";
import { rummyLayout } from "@/lib/cards-layout";
import { addTo, canAdd, canLay, canThrow, computerRummy, layDown, nextHand, take, throwAway } from "@/lib/cards-rummy";
import { roomOf } from "@/lib/carriage-room";
import { cardSound, drawSound } from "@/lib/game-sounds";

const THINKING = 850; // ms
const listed = (cards) => cards.map(nameOf).join(", ").replace(/, ([^,]*)$/, " and the $1").replaceAll(", ", ", the ");

/** What the computer just did, in words. */
function told(before, after) {
  if (after.melds.length > before.melds.length) return `The computer laid down the ${listed(last(after.melds))}.`;
  const at = after.melds.findIndex((meld, index) => meld.length > before.melds[index].length);
  if (at >= 0) return `The computer added the ${nameOf(after.melds[at].find((card) => !before.melds[at].includes(card)))}.`;
  if (after.hands[1].length > before.hands[1].length) return after.took === null ? "The computer took a card from the deck." : `The computer took the ${nameOf(after.took)}.`;
  return after.pile.length > before.pile.length ? `The computer threw away the ${nameOf(last(after.pile))}.` : "";
}

/** Rummy against the computer. */
export default function Rummy({ plan, place, all: { back, sort }, game, wins, dealing, onKeep, onDeal, onSort, onRules }) {
  const layout = useMemo(() => rummyLayout(game, sort, roomOf(plan)), [game, sort, plan]);
  const [chosen, setChosen] = useState([]);
  const [said, setSaid] = useState("");
  const { hands, stock, pile, melds, scores, result, phase } = game;
  const mine = game.turn === 0 && !result;
  const [one] = chosen.length === 1 ? chosen : [];
  const throwable = mine && one !== undefined && canThrow(game, one);
  const layable = mine && canLay(game, chosen);
  const placesFor = (card) => [...(canThrow(game, card) ? ["pile"] : []), ...melds.flatMap((_, at) => (canAdd(game, card, at) ? [`m${at}`] : []))];

  const latest = useRef(null);
  useEffect(() => {
    latest.current = () => {
      const next = computerRummy(game);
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

  const act = (next, sound = cardSound) => {
    if (next === game) return;
    sound();
    setChosen([]);
    setSaid("");
    onKeep(next);
  };
  const put = (card, place) => act(place === "pile" ? throwAway(game, card) : addTo(game, card, Number(place.slice(1))));
  const nameFor = ({ card, pile: from }) => {
    if (!mine) return null;
    if (from === "hand") return nameOf(card);
    if (phase === "draw") {
      if (from === "stock") return card === undefined || card === last(stock) ? "Take from the deck" : null;
      return from === "pile" && card !== undefined && card === last(pile) ? `Take the ${nameOf(card)}` : null;
    }
    if (one === undefined || !placesFor(one).includes(from)) return null;
    if (from === "pile") return card === undefined || card === last(pile) ? `Throw away the ${nameOf(one)}` : null;
    return `Add the ${nameOf(one)} here, beside the ${nameOf(card)}`;
  };
  const onPress = ({ card, pile: from }) => {
    if (from !== "hand") return phase === "draw" ? act(take(game, from), drawSound) : put(one, from);
    if (phase === "draw") { setSaid("Take a card first, from the deck or the one beside it."); return false; }
    setSaid("");
    return setChosen((now) => (now.includes(card) ? now.filter((other) => other !== card) : [...now, card]));
  };
  const step = !mine ? "" : phase === "draw" ? "Your turn. Take a card." : layable ? "That can go down." : chosen.length === 0 ? "Choose cards to lay down, or one to throw away." : chosen.length === 1 ? (throwable ? "Throw it away, or choose more to go with it." : "You’ve just taken that one, so it can’t go straight back.") : "Those don’t go together yet.";
  const status = result ? said : [said, step].filter(Boolean).join(" ") || "The computer is thinking.";
  const won = result?.winner === 0;

  const words = result ? `${result.match ? (won ? "You win the game." : "The computer wins the game.") : result.winner === null ? "A tie." : won ? "You take this one." : "The computer takes this one."} ${result.blocked ? "The deck ran out. " : ""}${result.points} ${result.points === 1 ? "point" : "points"}.` : status;
  const keys = [
    ...(result ? [{ label: result.match ? "Play again" : "Next hand", ready: true, span: true, onPress: () => { setSaid(""); setChosen([]); onDeal(nextHand(game)); } }, null] : [
      { label: "Lay down", ready: layable, off: !layable, onPress: () => act(layDown(game, chosen)) },
      { label: plan.shape === "narrow" ? "Throw" : "Throw away", name: "Throw away", off: !throwable, onPress: () => put(one, "pile") },
    ]),
    { label: plan.wide ? (sort === "suit" ? "By number" : "By suit") : "Sort", name: sort === "suit" ? "Sort by number" : "Sort by suit", onPress: () => onSort(sort === "suit" ? "rank" : "suit") },
    { label: "Rules", onPress: onRules },
  ];

  return (
    <Desk plan={plan} place={place} won={wins} status={words} score={`You ${scores[0]} · Computer ${scores[1]}`} keys={keys}>
      <Table label="Rummy table" layout={layout} back={back} dealing={dealing} picked={chosen} places={mine && phase === "play" && one !== undefined ? placesFor(one) : []} nameFor={nameFor} onPress={onPress} onMiss={() => setChosen([])} dragFor={({ card, pile: from }) => (mine && from === "hand" && phase === "play" ? { cards: [card], places: placesFor(card) } : null)} onDrop={({ card }, to) => put(card, to)} />
    </Desk>
  );
}
