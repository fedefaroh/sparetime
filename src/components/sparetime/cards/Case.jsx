import { useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import { faceOf } from "@/components/sparetime/cards/Table";
import { LEVELS, TARGET } from "@/lib/cards-eights";
import { GAMES } from "@/lib/cards-saved";
import { knockSound } from "@/lib/game-sounds";

const RULES = {
  klondike: ["Bring every suit home, from its ace up to its king. On the table, build down by one, a hollow suit on a solid one or a solid on a hollow. Only a king can start an empty column.", "Drag a card, or press it and then press where it goes. Press a card twice and it finds its own place. Press the deck to turn over more.", "Every deal has been won once before you get it, so there is always a way."],
  freecell: ["Every card is face up from the start, so it’s all thinking. Bring each suit home, from ace to king, and build down on the table, hollow on solid.", "The four cells at the top left hold one card each while you make room. The more empty cells and columns, the longer the run you can move.", "Very nearly every deal can be won."],
  golf: ["Clear the table. Press the last card of any column when it’s one higher or one lower than the card at the bottom, whatever its suit. Nothing goes between a king and an ace.", "When nothing fits, turn over the deck. What’s left at the end is your score, and lower is better.", "Every deal has been cleared once before you get it."],
  eights: ["Be the first to run out of cards. Play one that matches the top card’s suit or its number.", "An eight goes on anything, and lets you call the suit that comes next. If nothing fits, draw up to three cards, then pass.", `Whoever goes out scores what the other is still holding: 50 for an eight, 10 for a court card, and the rest at their number. The first to ${TARGET} wins.`],
  rummy: ["Collect sets, three or four of a kind, and runs, three or more in a row in one suit. Aces are low.", "Each turn, take a card from the deck or the one thrown away last. Lay down a set or a run if you have one, add single cards to anything on the table, then throw one away.", `Whoever runs out of cards first scores what the other is still holding: 10 for a court card, 1 for an ace, and the rest at their number. The first to ${TARGET} wins.`],
};
// A few cards that say what the game is: aces to go home, four cells, one up and one down, four eights, and a run.
const FAN = { klondike: [0, 13, 26, 39], freecell: [51, 11, 23, 9], golf: [5, 19, 33, 45], eights: [7, 20, 33, 46], rummy: [23, 24, 25] };

/** The case the cards came in, open: how the game goes, and how to play it. */
export default function Case({ plan, place, id, record, level: last, turn, playing, onTurn, onStart, onCancel }) {
  const versus = id === "eights" || id === "rummy", [level, setLevel] = useState(last ?? "easy"), { pocket, scale } = plan;
  const { won, lost = 0, best = null } = record;
  const notes = [id === "golf" && best !== null && (best === 0 ? "Your best: all clear." : `Your best: ${best} left.`), versus ? won + lost > 0 && `Against the computer: ${won} won, ${lost} lost.` : won > 0 && `${won} won so far.`, playing && "A new deal ends the game you’re playing."].filter(Boolean).join(" ");
  const options = versus ? Object.entries(LEVELS) : id === "klondike" ? [[1, "Turn one"], [3, "Turn three"]] : null, value = versus ? level : turn;
  const card = pocket ? Math.max(44, Math.floor((pocket.h * scale * 0.62) / 22) * 22) : 0, [startAt, backAt] = plan.keys;
  return (
    <section aria-label={GAMES[id]}>
      <div tabIndex={0} role="group" aria-label={`How ${GAMES[id]} goes`} className="st-cards-rules" style={place(plan.rules)}>
        <h2 tabIndex={-1} data-lid><Cut>{GAMES[id]}</Cut></h2>
        {RULES[id].map((text) => <p key={text}>{text}</p>)}
        {notes ? <p>{notes}</p> : null}
      </div>
      {pocket ? <div aria-hidden="true" className="st-cards-fan" style={{ ...place(pocket), "--many": FAN[id].length }}>{FAN[id].map((one, i) => <span key={one} className="st-card" style={{ ...faceOf(one), width: card, "--at": i - (FAN[id].length - 1) / 2 }} />)}</div> : null}
      {options ? <div role="group" aria-label={versus ? "The computer" : "Cards to turn over"} className="st-bench-keys" data-fill style={place(plan.choice)}>{options.map(([key, words]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => { knockSound(0.2); (versus ? setLevel : onTurn)(key); }} className="st-hand st-button">{words}</button>)}</div> : null}
      <div className="st-bench-keys" data-fill style={place(onCancel ? startAt : { ...startAt, w: backAt.x + backAt.w - startAt.x })}><button type="button" data-ready="" onClick={() => onStart(level)} className="st-hand st-button">{versus ? "Deal" : "New deal"}</button></div>
      {onCancel ? <div className="st-bench-keys" data-fill style={place(backAt)}><button type="button" onClick={onCancel} className="st-hand st-button">{playing ? "Keep playing" : "Back"}</button></div> : null}
    </section>
  );
}
