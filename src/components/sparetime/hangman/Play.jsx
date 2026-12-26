import { useEffect, useRef, useState } from "react";
import Field, { pieceOf } from "@/components/sparetime/hangman/Field";
import Keys from "@/components/sparetime/hangman/Keys";
import Word from "@/components/sparetime/hangman/Word";
import ShareToBulletin from "@/components/sparetime/ShareToBulletin";
import { LEVELS, anotherWord, askClue, boxName, canAsk, clueOf, entryOf, guessLetter, standing } from "@/lib/hangman-logic";
import { playHangman } from "@/lib/hangman-store";
import { letterSound, wordSound } from "@/lib/system-sounds";

const COUNT = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

/** What the last thing done came to. */
function sayLetter(letter, { word }, { misses }) {
  const times = [...word].filter((one) => one === letter).length;
  const name = letter.toUpperCase();
  if (times) return `${COUNT[times] ?? times} ${name}${times > 1 ? "s" : ""}.`;
  return `No ${name}. The scarecrow has ${pieceOf(misses)}.`;
}

/** The field, the word and the letters. */
export default function Play({ game, onSetWord }) {
  const { round } = game;
  const { misses, left, right, status } = standing(round);
  const over = status !== "playing";
  const [note, setNote] = useState("");
  const nextRef = useRef(null);
  const wordRef = useRef(null);
  const dealt = useRef(false);

  const letter = (value) => {
    const before = game;
    const after = playHangman((current) => guessLetter(current, value));
    if (after.round === before.round) return;
    const now = standing(after.round);
    if (now.status === "playing") letterSound(after.round.word.includes(value));
    else wordSound(now.status === "won");
    setNote(sayLetter(value, after.round, now));
  };
  const latest = useRef(letter);
  useEffect(() => {
    latest.current = letter;
  });
  // Letters can be typed, except into a field, with a shortcut held, or behind the Menu or a question.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!/^[a-z]$/i.test(event.key) || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      if (event.target.closest?.("input, textarea, select, [contenteditable]") || document.querySelector('[data-window-titlebar] [aria-expanded="true"], [aria-modal="true"]')) return;
      latest.current(event.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // The letters and the "Next word" button take each other's place, so the focus goes along.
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
    playHangman(anotherWord);
  };
  const clue = clueOf(round);
  const from = round.friend ? "A word set for you" : `${boxName(entryOf(round.word).box)} · ${LEVELS[entryOf(round.word).level]}`;
  const result = status === "won" ? "You found it. The crows are in the corn." : "The scarecrow is up, and the crows have gone.";

  return (
    <div className="space-y-5">
      <Field misses={misses} crows={right.length} status={status} />
      <section ref={wordRef} tabIndex={-1} aria-label="The word" className="space-y-3 text-center outline-none">
        <p className="text-sm text-[var(--st-ink-soft)]">{from}</p>
        <Word word={round.word} guessed={round.guessed} over={over} />
        <p role="status" className="min-h-[1.6em]">{over ? result : note || (misses ? `${left} ${left === 1 ? "miss" : "misses"} left.` : "Six misses, and the scarecrow is finished.")}{!over && note ? ` ${left} ${left === 1 ? "miss" : "misses"} left.` : ""}</p>
        {clue && (round.hinted || over) ? <p className="mx-auto max-w-[30rem] text-[17px]">“{clue}”</p> : null}
      </section>
      {over ? (
        <div className="flex flex-wrap justify-center gap-2">
          <button ref={nextRef} type="button" onClick={next} className="st-hand st-button st-button-primary">{round.friend ? "Play on your own" : "Next word"}</button>
          {round.friend ? <button type="button" onClick={onSetWord} className="st-hand st-button">Set another</button> : null}
          {status === "won" && !round.friend ? <ShareToBulletin from="hangman" share={{ kind: "result", id: "hangman", title: `Found “${round.word}” with ${left} ${left === 1 ? "miss" : "misses"} to spare`, text: "" }} /> : null}
        </div>
      ) : (
        <>
          <Keys guessed={round.guessed} word={round.word} onLetter={letter} />
          <div className="flex flex-wrap justify-center gap-2">
            {canAsk(round) ? <button type="button" onClick={() => { const { round: now } = playHangman(askClue); letterSound(false); setNote(`The scarecrow has ${pieceOf(standing(now).misses)}.`); wordRef.current?.focus({ preventScroll: true }); }} className="st-hand st-button st-button-quiet">Ask for a clue (costs a miss)</button> : null}
            <button type="button" onClick={next} className="st-hand st-button st-button-quiet">{round.friend ? "Play on your own" : "Try another word"}</button>
          </div>
        </>
      )}
    </div>
  );
}
