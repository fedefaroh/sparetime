import { useState } from "react";
import { LONGEST_CLUE, setWord } from "@/lib/hangman-logic";
import { playHangman } from "@/lib/hangman-store";

const FIELD = "h-11 w-full border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 text-[16px]";

/** One person writes a word, and hands the computer to another. */
export default function SetWord({ headingRef, onPlay }) {
  const [word, setText] = useState("");
  const [clue, setClue] = useState("");
  const [error, setError] = useState("");
  const submit = (event) => {
    event.preventDefault();
    const { round, error: wrong } = setWord(word, clue);
    if (wrong) {
      setError(wrong);
      event.currentTarget.elements.word.focus();
      return;
    }
    playHangman((game) => ({ ...game, round }));
    onPlay();
  };
  return (
    <form onSubmit={submit} noValidate className="max-w-[28rem] space-y-5">
      <div className="space-y-2">
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.75rem] leading-tight outline-none">Set a word for someone</h3>
        <p>Write it while they look away, then hand this over. It isn’t counted with your own words.</p>
      </div>
      <div className="space-y-1">
        <label htmlFor="hangman-word" className="font-semibold">The word</label>
        <input id="hangman-word" name="word" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={60} value={word} aria-invalid={error ? true : undefined} aria-describedby="hangman-word-note" onChange={(event) => { setText(event.target.value); setError(""); }} className={FIELD} />
        <p id="hangman-word-note" role={error ? "alert" : undefined} className="text-sm text-[var(--st-ink-soft)]">{error || "A name or a few words will do too."}</p>
      </div>
      <div className="space-y-1">
        <label htmlFor="hangman-clue" className="font-semibold">A clue, if you’re feeling kind</label>
        <input id="hangman-clue" autoComplete="off" maxLength={LONGEST_CLUE} value={clue} onChange={(event) => setClue(event.target.value)} className={FIELD} />
      </div>
      <button type="submit" className="st-hand st-button st-button-primary">Hide it and hand over</button>
    </form>
  );
}
