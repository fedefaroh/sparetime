// Digits as lit dots, five wide and seven high, on Clock's dark display.
const DIGITS = {
  0: "01110100011001110101110011000101110",
  1: "00100011000010000100001000010001110",
  2: "01110100010000100010001000100011111",
  3: "11111000100010000010000011000101110",
  4: "00010001100101010010111110001000010",
  5: "11111100001111000001000011000101110",
  6: "00110010001000011110100011000101110",
  7: "11111000010001000100010000100001000",
  8: "01110100011000101110100011000101110",
  9: "01110100011000101111000010001001100",
};
const NARROW = { ":": "0010100", ".": "0000001" };

/** `text` holds digits, ":" and "."; `label` is what is read aloud, or nothing where it is said elsewhere. */
export default function DotTime({ text, label, className = "" }) {
  const lit = [];
  const unlit = [];
  let x = 0;
  for (const sign of text) {
    const [dots, wide] = sign in DIGITS ? [DIGITS[sign], 5] : [NARROW[sign], 1];
    [...dots].forEach((dot, index) => (dot === "1" ? lit : wide > 1 ? unlit : []).push(`M${x + (index % wide)} ${Math.floor(index / wide)}h.86v.86h-.86z`));
    x += wide + 1;
  }
  return (
    <svg viewBox={`0 0 ${x - 1.14} 6.86`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} className={`block ${className}`}>
      <path d={unlit.join("")} fill="currentColor" opacity="0.08" />
      <path d={lit.join("")} fill="currentColor" />
    </svg>
  );
}
