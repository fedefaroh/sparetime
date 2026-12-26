import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { LEVELS } from "@/lib/dice-games";

const RULES = {
  point: ["The Point is a headland with a lighthouse, and you’re bringing in the fishing boats. Your first throw sends one out. A 7 or 11 brings it straight in. A 2, 3 or 12 loses it. Any other number is where it waits, and the lamp is lit.", "Throw that number again and it’s home. Throw a 7 first and the fog takes every boat still out, and your turn with them. In a game for two, a lost boat gives the other player 1.", "While you wait you can send another boat out with a throw: more to bring home, and more to lose. Burn a flare if you feel a 7 coming, and the boats turn back safe. You have eight boats and three flares."],
  pig: ["Throw one die as often as you like, and each throw adds up. Stop and it’s yours. Throw a one and you lose what this turn had made.", "The first to 100 wins. On your own, see how few turns it takes."],
  box: ["Throw two dice, then shut any open tiles that add up to them. A nine can shut 9, or 5 and 4, or 2, 3 and 4.", "When nothing fits, what’s still open is your score, and the lowest wins. Shut all nine for a perfect box."],
  five: ["Three throws a turn, keeping whichever dice you like in between. Then fill one box on your card, even if it scores nothing.", "Thirteen boxes, one turn for each. The highest card wins. It takes about twenty minutes."],
};
const GOALS = { point: (best) => `Your best catch on your own: ${best}.`, pig: (best) => `Your best on your own: 100 in ${best} ${best === 1 ? "turn" : "turns"}.`, box: (best) => (best ? `Your best box on your own: ${best} left.` : "You have shut the box on your own."), five: (best) => `Your best card on your own: ${best}.` };

/** What the game is, and who to play it with. */
export default function GameSetup({ id, name, record, last, playing, onStart, onCancel }) {
  const [against, setAgainst] = useState(!last ? "computer" : Object.hasOwn(LEVELS, last) ? "computer" : last);
  const [level, setLevel] = useState(Object.hasOwn(LEVELS, last ?? "") ? last : "easy");
  const { best, wins, losses } = record;
  return (
    <section aria-label={`Start ${name}`} className="mx-auto w-full max-w-[32rem] space-y-5">
      <div className="space-y-2">
        <h3 tabIndex={-1} className="font-display text-[1.5rem] leading-tight outline-none">{name}</h3>
        {RULES[id].map((text) => <p key={text} className="text-[15px]">{text}</p>)}
      </div>
      <Choice label="Play" options={[["alone", "On your own"], ["computer", "The computer"], ["friend", "A friend"]]} value={against} onChange={setAgainst} />
      {against === "computer" ? <Choice label="Level" options={Object.entries(LEVELS)} value={level} onChange={setLevel} /> : null}
      {best !== null || wins + losses ? (
        <p className="text-[15px] text-[var(--st-ink-soft)]">
          {[best !== null && GOALS[id](best), wins + losses > 0 && `Against the computer: ${wins} won, ${losses} lost.`].filter(Boolean).join(" ")}
        </p>
      ) : null}
      {playing ? <p className="text-sm">Starting a new game ends the one you&apos;re playing.</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onStart(against === "computer" ? level : against)} className="st-hand st-button st-button-primary">Start game</button>
        {onCancel ? <button type="button" onClick={onCancel} className="st-hand st-button">{playing ? "Keep playing" : "Cancel"}</button> : null}
      </div>
    </section>
  );
}
