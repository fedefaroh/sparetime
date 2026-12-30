import { useState } from "react";
import { LONGEST_CLUE, setWord } from "@/lib/hangman-logic";
import { playHangman } from "@/lib/hangman-store";

/** One person chalks up a word, and hands the computer to another. */
export default function Slate({ plan, place, onField }) {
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
    onField();
  };
  return (
    <form onSubmit={submit} noValidate className="st-slate" style={place(plan.slate)}>
      <h2>A word for someone</h2>
      <p id="hangman-word-note" role={error ? "alert" : undefined}>{error || "Write it while they look away. A name or a few words will do too."}</p>
      <label><span>The word</span><input name="word" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={60} value={word} aria-invalid={error ? true : undefined} aria-describedby="hangman-word-note" onChange={(event) => { setText(event.target.value); setError(""); }} /></label>
      <label><span>A clue, if you’re feeling kind</span><input autoComplete="off" maxLength={LONGEST_CLUE} value={clue} onChange={(event) => setClue(event.target.value)} /></label>
      <button type="submit" className="st-hand">Hide it and hand over</button>
    </form>
  );
}
