const LETTER = /[a-z]/;

/** The word, a place for each letter. Once it's over the letters never found are shown lighter. */
export default function Word({ word, guessed, over }) {
  const said = [...word].map((one) => (!LETTER.test(one) ? (one === " " ? "space" : one) : guessed.includes(one) || over ? one.toUpperCase() : "blank")).join(", ");
  return (
    <p className="st-word" style={{ "--longest": Math.max(...word.split(" ").map((part) => part.length)) }}>
      <span className="sr-only">{over ? `The word was ${word}.` : `The word so far: ${said}.`}</span>
      {word.split(" ").map((part, index) => (
        <span key={index} aria-hidden="true" className="st-word-part">
          {[...part].map((one, at) => {
            const found = guessed.includes(one);
            if (!LETTER.test(one)) return <span key={at} className="font-display">{one}</span>;
            return <span key={at} className={`st-letter font-display ${found ? "" : "is-missed"}`}>{found || over ? one : ""}</span>;
          })}
        </span>
      ))}
    </p>
  );
}
