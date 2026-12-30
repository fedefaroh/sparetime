import { useEffect, useMemo, useRef, useState } from "react";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Field, { pieceOf } from "@/components/sparetime/hangman/Field";
import Cut from "@/components/sparetime/home/Cut";
import { isProgramLaunchable } from "@/lib/availability";
import { ALPHABET } from "@/lib/field-room";
import { letterSound, wordSound } from "@/lib/game-sounds";
import { LEVELS, anotherWord, askClue, boxName, canAsk, clueOf, entryOf, guessLetter, standing } from "@/lib/hangman-logic";
import { playHangman } from "@/lib/hangman-store";
import { LANDS, PUTS } from "@/lib/scarecrow-field";

const COUNT = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

/** What the last thing done came to. */
function sayLetter(letter, { word }, { misses }) {
  const times = [...word].filter((one) => one === letter).length, name = letter.toUpperCase();
  if (times) return `${COUNT[times] ?? times} ${name}${times > 1 ? "s" : ""}.`;
  return `No ${name}. The scarecrow has ${pieceOf(misses)}.`;
}

/** Out in the field: the word on the fence, and a letter on each nail. */
export default function Play({ plan, place, part, game, onShed, onSlate }) {
  const { round } = game, { reduceMotion } = useSparetime(), { isInstalled } = useInstalledPrograms();
  const { misses, left, right, status } = useMemo(() => standing(round), [round]);
  const over = status !== "playing", narrow = plan.shape !== "wide";
  const [note, setNote] = useState("");
  const [last, setLast] = useState(null);
  const nextRef = useRef(null), wordRef = useRef(null), dealt = useRef(false);

  const letter = (value) => {
    const before = game, after = playHangman((current) => guessLetter(current, value));
    if (after.round === before.round) return;
    const now = standing(after.round), good = after.round.word.includes(value), wait = reduceMotion ? 0 : (good ? LANDS : PUTS) / 1000;
    letterSound(good, wait);
    if (now.status !== "playing") wordSound(now.status === "won", wait + 0.18);
    setLast(value);
    setNote(sayLetter(value, after.round, now));
  };
  const latest = useRef(letter);
  useEffect(() => { latest.current = letter; });
  // Letters can be typed, except into a field, with a shortcut held, or behind a question.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!/^[a-z]$/i.test(event.key) || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      if (event.target.closest?.("input, textarea, select, [contenteditable]") || document.querySelector('[aria-modal="true"]')) return;
      latest.current(event.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // When a word is over the focus goes to the next one, and with it back to the fence.
  const wasOver = useRef(over);
  useEffect(() => {
    if (over && !wasOver.current) nextRef.current?.focus({ preventScroll: true });
    if (!over && dealt.current) wordRef.current?.focus({ preventScroll: true });
    dealt.current = false;
    wasOver.current = over;
  }, [over, round.word]);

  const next = () => {
    dealt.current = true;
    setNote("");
    setLast(null);
    playHangman(anotherWord);
  };
  const ask = () => {
    const { round: now } = playHangman(askClue);
    letterSound(false, reduceMotion ? 0 : PUTS / 1000);
    setNote(`The scarecrow has ${pieceOf(standing(now).misses)}.`);
    wordRef.current?.focus({ preventScroll: true });
  };
  const clue = clueOf(round), entry = round.friend ? null : entryOf(round.word);
  const from = entry ? `${boxName(entry.box)}, ${LEVELS[entry.level].toLowerCase()}` : "A word set for you";
  const count = over ? (status === "won" ? "Found" : "Not this time") : `${left} ${left === 1 ? "miss" : "misses"} left`;
  const result = status === "won" ? "You found it. The crows are in the corn." : "The scarecrow is up, and the crows have gone.";
  const says = over ? result : note, telling = clue && (round.hinted || over);
  const shares = status === "won" && !round.friend && isProgramLaunchable("bulletin") && isInstalled("bulletin");
  const [clueAt, nextAt, shedAt, slateAt] = plan.foot;
  return (
    <>
      <section ref={wordRef} tabIndex={-1} aria-label="The word" className="st-field-place">
        <Field plan={plan} part={part} place={place} round={round} misses={misses} right={right} status={status} last={last} />
        <div className="st-field-says" style={place(plan.says)}>
          <p><b><Cut>{from}</Cut></b> <span><Cut>{count}</Cut></span></p>
          <p role="status" data-under={(narrow && telling && !over) || undefined}>{says || (telling ? "" : misses ? "" : "Six misses, and the scarecrow is finished.")}{says && !over ? <span className="sr-only">{` ${count}.`}</span> : null}</p>
          {telling ? <p data-clue="">“{clue}”</p> : null}
        </div>
      </section>
      <div role="group" aria-label="Letters">
        {ALPHABET.map((one, i) => {
          const used = round.guessed.includes(one), good = used && round.word.includes(one), name = one.toUpperCase();
          return <button key={one} type="button" aria-disabled={used || over || undefined} data-used={used ? (good ? "in" : "out") : undefined} aria-label={used ? `${name}, ${good ? "in the word" : "not in the word"}` : name} onClick={() => (used || over ? null : letter(one))} className="st-hand st-tag" style={place(plan.keys[i])}><Cut>{name}</Cut></button>;
        })}
      </div>
      <div className="st-bench-keys" data-fill style={place(clueAt)}>
        {shares ? <ShareToBulletin from="hangman" label={narrow ? "Share" : undefined} share={{ kind: "result", id: "hangman", title: `Found “${round.word}” with ${left} ${left === 1 ? "miss" : "misses"} to spare`, text: "" }} />
          : <button type="button" disabled={!canAsk(round)} onClick={ask} aria-label="Clue, for a miss" className="st-hand st-button">{narrow ? "Clue" : "Clue, for a miss"}</button>}
      </div>
      <div className="st-bench-keys" data-fill style={place(nextAt)}><button ref={nextRef} type="button" data-ready={over || undefined} aria-label={over ? "Next word" : narrow ? "Skip to another word" : "Another word"} onClick={next} className="st-hand st-button">{over ? (narrow ? "Next" : "Next word") : narrow ? "Skip" : "Another word"}</button></div>
      <div className="st-bench-keys" data-fill style={place(shedAt)}><button type="button" data-shed onClick={onShed} aria-label="Word boxes" className="st-hand st-button">{narrow ? "Boxes" : "Word boxes"}</button></div>
      <div className="st-bench-keys" data-fill style={place(slateAt)}><button type="button" data-slate onClick={onSlate} aria-label={narrow ? "Set one, a word for someone" : "Set a word for someone"} className="st-hand st-button">{narrow ? "Set one" : "Set a word"}</button></div>
    </>
  );
}
