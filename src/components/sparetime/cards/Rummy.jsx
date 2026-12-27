import { useEffect, useMemo, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import Frame from "@/components/sparetime/cards/Frame";
import Setup from "@/components/sparetime/cards/Setup";
import Table from "@/components/sparetime/cards/Table";
import { last, nameOf } from "@/lib/cards-deck";
import { TARGET } from "@/lib/cards-eights";
import { rummyLayout } from "@/lib/cards-layout";
import { addTo, canAdd, canLay, canThrow, computerRummy, dealRummy, layDown, nextHand, take, throwAway } from "@/lib/cards-rummy";
import { cardSound, dealSound, drawSound } from "@/lib/game-sounds";

const RULES = ["Collect sets, three or four of a kind, and runs, three or more in a row in one suit. Aces are low.", "Each turn, take a card from the deck or the one thrown away last. Lay down a set or a run if you have one, add single cards to anything on the table, then throw one away.", `Whoever runs out of cards first scores what the other is still holding: 10 for a court card, 1 for an ace, and the rest at their number. The first to ${TARGET} wins.`];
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

export default function Rummy({ all, onKeep, onSort }) {
  const game = all.games.rummy;
  const [setup, setSetup] = useState(!game);
  const start = (level) => {
    dealSound();
    onKeep(dealRummy({ level }));
    setSetup(false);
  };
  if (setup || !game) return <Setup name="Rummy" rules={RULES} record={all.records.rummy} level={game?.level} playing={Boolean(game && !game.result?.match)} onStart={start} onCancel={game ? () => setSetup(false) : null} />;
  return <Play game={game} back={all.back} sort={all.sort} onKeep={onKeep} onSort={onSort} onSetup={() => setSetup(true)} />;
}

function Play({ game, back, sort, onKeep, onSort, onSetup }) {
  const layout = useMemo(() => rummyLayout(game, sort), [game, sort]);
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
    if (phase === "draw") return setSaid("Take a card first, from the deck or the one beside it.");
    setSaid("");
    return setChosen((now) => (now.includes(card) ? now.filter((other) => other !== card) : [...now, card]));
  };
  const step = !mine ? "" : phase === "draw" ? "Your turn. Take a card." : layable ? "That can go down." : chosen.length === 0 ? "Choose cards to lay down, or one to throw away." : chosen.length === 1 ? (throwable ? "Throw it away, or choose more to go with it." : "You’ve just taken that one, so it can’t go straight back.") : "Those don’t go together yet.";
  const status = result ? said : [said, step].filter(Boolean).join(" ") || "The computer is thinking.";
  const won = result?.winner === 0;

  return (
    <Frame
      status={status}
      score={`You ${scores[0]} · Computer ${scores[1]}`}
      ratio={(layout.wide + 0.4) / (layout.tall + 0.4)}
      rules={RULES}
      table={
        <>
          <Table label="Rummy table" layout={layout} back={back} picked={chosen} places={mine && phase === "play" && one !== undefined ? placesFor(one) : []} nameFor={nameFor} onPress={onPress} dragFor={({ card, pile: from }) => (mine && from === "hand" && phase === "play" ? { cards: [card], places: placesFor(card) } : null)} onDrop={({ card }, place) => put(card, place)} />
          {result ? (
            <GameOverlay title={result.match ? (won ? "You win the game." : "The computer wins the game.") : result.winner === null ? "A tie." : won ? "You take this one." : "The computer takes this one."} actions={[{ label: result.match ? "Play again" : "Next hand", onClick: () => { dealSound(); setSaid(""); setChosen([]); onKeep(nextHand(game)); } }]}>
              <p className="text-[15px]">{`${result.blocked ? "The deck ran out. " : ""}${result.points} ${result.points === 1 ? "point" : "points"}. You ${scores[0]}, computer ${scores[1]}.`}</p>
            </GameOverlay>
          ) : null}
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-disabled={!layable || undefined} onClick={() => (layable ? act(layDown(game, chosen)) : null)} className="st-hand st-button">Lay down</button>
        <button type="button" aria-disabled={!throwable || undefined} onClick={() => (throwable ? put(one, "pile") : null)} className="st-hand st-button">Throw away</button>
        <button type="button" onClick={() => onSort(sort === "suit" ? "rank" : "suit")} className="st-hand st-button">{sort === "suit" ? "Sort by number" : "Sort by suit"}</button>
        <button type="button" onClick={onSetup} className="st-hand st-button st-button-quiet ml-auto">New game</button>
      </div>
    </Frame>
  );
}
