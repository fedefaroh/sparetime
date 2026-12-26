const ALPHABET = [..."abcdefghijklmnopqrstuvwxyz"];

/** The alphabet. A used letter stays where it is and says how it went. */
export default function Keys({ guessed, word, onLetter }) {
  return (
    <div role="group" aria-label="Letters" className="st-keys">
      {ALPHABET.map((letter) => {
        const used = guessed.includes(letter);
        const right = used && word.includes(letter);
        const name = letter.toUpperCase();
        return (
          <button key={letter} type="button" aria-disabled={used || undefined} aria-label={used ? `${name}, ${right ? "in the word" : "not in the word"}` : name} onClick={() => (used ? null : onLetter(letter))} className={`st-hand st-key ${right ? "st-on" : used ? "is-out" : ""}`}>{name}</button>
        );
      })}
    </div>
  );
}
