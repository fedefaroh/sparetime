import { money } from "@/lib/exchange-simulation";

const [W, H, PAD] = [600, 160, 10];

/** A value day by day, with its highest and lowest written beside it. `marks` are days something was bought or sold. */
export default function PriceLine({ values, day, label, marks = [], paid = 0 }) {
  if (values.length < 2) return <p className="text-sm text-[var(--st-ink-soft)]">The line begins tomorrow.</p>;
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const range = high - low || 1;
  const x = (at) => PAD + (at / (values.length - 1)) * (W - PAD * 2);
  const y = (value) => H - PAD - ((value - low) / range) * (H - PAD * 2);
  const first = day - values.length + 1;
  const shown = marks.filter((mark) => mark.day >= first && mark.day <= day);
  const text = `${label} over ${values.length} days: from ${money(values[0])} to ${money(values.at(-1))}. Lowest ${money(low)}, highest ${money(high)}.`;
  return (
    <figure className="space-y-1">
      <p className="text-sm text-[var(--st-ink-soft)]">Highest {money(high)}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={text} className="block w-full border-y border-[var(--st-line)]">
        {paid > low && paid < high ? <line x1="0" x2={W} y1={y(paid)} y2={y(paid)} stroke="currentColor" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" /> : null}
        <polyline points={values.map((value, at) => `${x(at)},${y(value)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {shown.map(({ day: on, side }, index) => <circle key={index} cx={x(on - first)} cy={y(values[on - first])} r="5" fill={side === "buy" ? "currentColor" : "var(--st-paper)"} stroke="currentColor" strokeWidth="2" />)}
      </svg>
      <figcaption className="flex flex-wrap justify-between gap-x-4 text-sm text-[var(--st-ink-soft)]"><span>Lowest {money(low)}</span><span>Day {first} to day {day}</span></figcaption>
      {shown.length ? <p className="text-sm text-[var(--st-ink-soft)]">Filled dots are where you bought, open ones where you sold.{paid > low && paid < high ? " The dotted line is what you paid." : ""}</p> : null}
    </figure>
  );
}
