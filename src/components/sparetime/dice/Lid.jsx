import { useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import { LEVELS } from "@/lib/dice-games";
import { GOALS } from "@/lib/dice-words";
import { knockSound } from "@/lib/game-sounds";

const RULES = {
  point: ["The Point is a headland with a lighthouse, and you’re bringing in the fishing boats. Your first throw sends one out. A 7 or 11 brings it straight in. A 2, 3 or 12 loses it. Any other number is where it waits, and the lamp is lit.", "Throw that number again and it’s home. Throw a 7 first and the fog takes every boat still out, and your turn with them. In a game for two, a lost boat gives the other player 1.", "While you wait you can send another boat out with a throw: more to bring home, and more to lose. Burn a flare if you feel a 7 coming, and the boats turn back safe. You have eight boats and three flares."],
  pig: ["Throw one die as often as you like, and each throw adds up. Stop and it’s yours. Throw a one and you lose what this turn had made.", "The first to 100 wins. On your own, see how few turns it takes."],
  box: ["Throw two dice, then shut any open tiles that add up to them. A nine can shut 9, or 5 and 4, or 2, 3 and 4.", "When nothing fits, what’s still open is your score, and the lowest wins. Shut all nine for a perfect box."],
  five: ["Three throws a turn, keeping whichever dice you like in between. Then fill one box on your card, even if it scores nothing.", "Thirteen boxes, one turn for each. The highest card wins. It takes about twenty minutes."],
};
const WHO = [["alone", "On your own"], ["computer", "The computer"], ["friend", "A friend"]], SHORT = { alone: "Alone", computer: "Computer", friend: "A friend" };

/** The lid of the box: what the game is, cut into it, and who to play it with. */
export default function Lid({ plan, place, id, name, record, last, playing, onStart, onCancel }) {
  const isLevel = Object.hasOwn(LEVELS, last ?? ""), [against, setAgainst] = useState(!last || isLevel ? "computer" : last), [level, setLevel] = useState(isLevel ? last : "easy");
  const { best, wins, losses } = record, wide = plan.shape === "wide", [startAt, backAt] = plan.keys;
  const notes = [best !== null && GOALS[id](best), wins + losses > 0 && `Against the computer: ${wins} won, ${losses} lost.`, playing && "Starting a new game ends the one you’re playing."].filter(Boolean).join(" ");
  const pick = (set) => (value) => { knockSound(0.2); set(value); };
  const choice = (label, options, value, set, at) => <div role="group" aria-label={label} className="st-bench-keys" data-fill style={place(at)}>{options.map(([key, words]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => pick(set)(key)} className="st-hand st-button">{words}</button>)}</div>;
  return (
    <section aria-label={`Start ${name}`}>
      <div tabIndex={0} role="group" aria-label={`How ${name} goes`} className="st-lid-rules" style={place(plan.rules)}>
        <h2 tabIndex={-1} data-lid><Cut>{name}</Cut></h2>
        {RULES[id].map((text) => <p key={text}>{text}</p>)}
        {notes && !wide ? <p>{notes}</p> : null}
      </div>
      {choice("Play", wide ? WHO : WHO.map(([key]) => [key, SHORT[key]]), against, setAgainst, plan.who)}
      {against === "computer" ? choice("Level", Object.entries(LEVELS), level, setLevel, plan.level) : null}
      {wide && notes ? <p className="st-lid-notes" style={place(plan.record)}>{notes}</p> : null}
      <div className="st-bench-keys" data-fill style={place(onCancel ? startAt : { ...startAt, w: backAt.x + backAt.w - startAt.x })}><button type="button" data-ready="" onClick={() => onStart(against === "computer" ? level : against)} className="st-hand st-button">Start game</button></div>
      {onCancel ? <div className="st-bench-keys" data-fill style={place(backAt)}><button type="button" onClick={onCancel} className="st-hand st-button">{playing ? "Keep playing" : "Back"}</button></div> : null}
    </section>
  );
}
