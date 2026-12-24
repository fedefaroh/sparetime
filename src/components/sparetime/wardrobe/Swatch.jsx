// Clothing colors are the person's own content, so they keep their color in every appearance.
const FILLS = {
  Black: "#1c1c1c", White: "#ffffff", Gray: "#8c8c8c", Beige: "#dcc9a6", Brown: "#75502f", Red: "#c23b32", Orange: "#e0812f",
  Yellow: "#ecc93f", Green: "#4b8657", Blue: "#3d6cae", Purple: "#7a559c", Pink: "#e29ab4",
};

/** A small square of the clothing's color; Mixed is shown as four. The color is always named in text beside it. */
export default function Swatch({ color }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 shrink-0 border border-[var(--st-border-strong)]">
      {FILLS[color] ? (
        <rect width="20" height="20" fill={FILLS[color]} />
      ) : (
        [FILLS.Red, FILLS.Yellow, FILLS.Blue, FILLS.Green].map((fill, index) => (
          <rect key={fill} x={(index % 2) * 10} y={Math.floor(index / 2) * 10} width="10" height="10" fill={fill} />
        ))
      )}
    </svg>
  );
}
