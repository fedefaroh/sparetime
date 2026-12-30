// What each game says about where it stands, in a sentence or two.
import { THROWS } from "./dice-games.js";
import { total } from "./dice-logic.js";
import { whatHappens } from "./dice-point.js";

export const namesOf = ({ who }) => (who === "alone" ? ["You"] : who === "friend" ? ["Player 1", "Player 2"] : ["You", "Computer"]);
export const does = (name, you, they) => (name === "You" ? `You ${you}` : `${name === "Computer" ? "The computer" : name} ${they}`);
const turnOf = (name) => (name === "You" ? "Your turn." : name === "Computer" ? "The computer’s turn." : `${name}’s turn.`);
const boats = (count) => `${count} ${count === 1 ? "boat" : "boats"}`;

function sayPoint(game, names) {
  const name = names[game.turn];
  if (!game.last) return `${turnOf(name)} A boat goes out with the first throw.`;
  const { last } = game;
  const now = whatHappens(last, game.dice);
  const says = [`${does(names[last.seat], "threw", "threw")} ${now.sum}.`];
  if (now.saved) says.push(`The flare was seen in time, and ${boats(now.saved)} turned back from the fog.`);
  else if (now.fog) says.push(`Fog. ${boats(last.out.length)} lost.`);
  if (now.home) says.push(now.pair ? `The boat on ${now.home} is home, and a pair fills its nets: ${now.brings}.` : `The boat on ${now.home} is home with ${now.brings}.`);
  if (now.fate === "straight") says.push(now.fog ? "The new boat slipped straight in: 1." : "Straight in: 1.");
  if (now.fate === "lost") says.push("The sea took the boat before it was clear of the rocks.");
  if (now.fate === "waits") says.push(`A boat waits on ${now.sum}.${game.scores.some(Boolean) ? "" : ` Throw ${now.sum} again to bring it in.`}`);
  if (says.length === 1) says.push("Nothing there. The boats wait.");
  if (game.turn !== last.seat) says.push(turnOf(name));
  return says.join(" ");
}

export function statusOf(id, game, names) {
  const name = names[game.turn];
  if (id === "point") return sayPoint(game, names);
  if (id === "pig") {
    if (game.lost) return `A one. ${does(names[names.length === 1 ? 0 : 1 - game.turn], "lose that turn’s points.", "loses that turn’s points.")} ${turnOf(name)}`;
    return game.pot ? `${does(name, "threw", "threw")} a ${game.die}. This turn has made ${game.pot}.` : turnOf(name);
  }
  if (id === "box") {
    if (game.done) return game.open.length ? `Nothing adds up to ${total(game.dice)}. ${does(name, "leave", "leaves")} ${total(game.open)}.` : `${does(name, "shut", "shut")} the box!`;
    return game.dice ? `${does(name, "threw", "threw")} ${total(game.dice)}.${name === "Computer" ? "" : " Choose tiles that add up to it."}` : turnOf(name);
  }
  if (!game.dice) return turnOf(name);
  const left = THROWS - game.thrown;
  return `${does(name, "threw", "threw")} ${game.dice.join(", ")}. ${left ? `${left} ${left === 1 ? "throw" : "throws"} left.${name === "Computer" ? "" : " Tap a die to keep it."}` : name === "Computer" ? "" : "Choose a box."}`;
}

/** The best that's been done alone at each game. */
export const GOALS = { point: (best) => `Your best catch on your own: ${best}.`, pig: (best) => `Your best on your own: 100 in ${best} ${best === 1 ? "turn" : "turns"}.`, box: (best) => (best ? `Your best box on your own: ${best} left.` : "You have shut the box on your own."), five: (best) => `Your best card on your own: ${best}.` };
