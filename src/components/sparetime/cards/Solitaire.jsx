import { useEffect, useMemo, useRef, useState } from "react";
import Desk from "@/components/sparetime/cards/Desk";
import Table from "@/components/sparetime/cards/Table";
import { last, nameOf } from "@/lib/cards-deck";
import { solitaireLayout } from "@/lib/cards-layout";
import { roomOf } from "@/lib/carriage-room";
import { GAMES } from "@/lib/cards-saved";
import { cardSound, drawSound } from "@/lib/game-sounds";
import { RULES, canMove, cardsHome, cardsLeft, finishMoves, hintFor, isStuck, moveName, placesFor, playMove, tableOf, undo } from "@/lib/solitaire";

const PLACE = { c: "an empty cell", f: "home", t: "an empty column", w: "the bottom card" };
const FINISH_STEP = 110; // ms

/** Klondike, FreeCell and Golf. `wins` is every game won at this table, and `onDeal` deals another. */
export default function Solitaire({ plan, place, kind, all, wins, dealing, onKeep, onDeal, onRules }) {
  const game = all.games[kind];
  const table = useMemo(() => tableOf(kind, game), [kind, game]);
  const layout = useMemo(() => solitaireLayout(kind, table, game.turn, roomOf(plan)), [kind, table, game.turn, plan]);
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
  const no = (words) => { clear(words); return false; };
  const play = (move) => {
    const next = playMove(kind, game, move);
    if (next === game) return;
    (move === "draw" ? drawSound : cardSound)();
    clear();
    onKeep(next);
  };
  const deal = () => {
    clear();
    setAsking(false);
    setFinishing(false);
    onDeal();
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
    if (over || finishing || asking) return null;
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
    if (kind === "golf") return to ? play(moveName({ ...next, to })) : no(`That has to be one higher or one lower than the ${nameOf(last(piles.w))}.`);
    if (picked?.from === next.from && picked.count === next.count) return to ? play(moveName({ ...next, to })) : no("There’s nowhere for that yet.");
    setPicked(next);
    setShown(null);
    return setSaid(to ? "" : `The ${nameOf(item.card)} has nowhere to go yet.`);
  };
  const dragFor = (item) => {
    if (!item.up || over || finishing || asking) return null;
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
  const ended = isWon ? `${kind === "golf" ? "All clear." : "Every card is home."} It took ${game.moves.length} moves.` : `${left} left. ${best === left ? "That’s your best round so far." : `Your best is ${best}.`}`;
  const status = asking ? "Deal again? This game ends here." : said || (over ? ended : stuck ? "Nothing more can move. Undo a little, or deal again." : ending ? "The rest is only tidying." : kind === "golf" ? `${left} to clear.` : left === 52 ? "Aces go home first." : `${left} still to come home.`);
  const score = kind === "golf" ? (best === null ? "" : best === 0 ? "Your best: all clear" : `Your best: ${best} left`) : won ? `${won} won` : "";
  const lastMove = last(game.moves);
  const to = lastMove === "draw" ? "w" : lastMove?.split(">")[1].split("*")[0];
  const lifted = to && piles[to] ? piles[to].slice(lastMove === "draw" ? -game.turn : -Number(lastMove.split("*")[1] ?? 1)) : [];
  const still = finishing || isWon;
  const keys = asking ? [{ label: "New deal", ready: true, span: true, onPress: deal }, null, { label: "Keep playing", span: true, onPress: () => setAsking(false) }, null] : [
    { label: "Undo", off: !game.moves.length || still, onPress: () => { cardSound(); clear(); onKeep(undo(game)); } },
    ending && !over ? { label: "Finish", ready: true, off: finishing, onPress: () => setFinishing(true) } : { label: "Hint", off: over || finishing, onPress: hint },
    { label: "Rules", onPress: onRules },
    { label: "New deal", ready: over, onPress: () => (game.moves.length && !over ? setAsking(true) : deal()) },
  ];

  return (
    <Desk plan={plan} place={place} won={wins} status={status} score={score} keys={keys}>
      <Table label={`${GAMES[kind]} table`} layout={layout} back={all.back} dealing={dealing} picked={shown?.cards ?? pickedCards} places={shown?.places ?? allowed} lifted={lifted} nameFor={nameFor} onPress={onPress} onMiss={() => clear()} dragFor={dragFor} onDrop={(item, where) => play(moveName({ ...take(item), to: where }))} />
    </Desk>
  );
}
