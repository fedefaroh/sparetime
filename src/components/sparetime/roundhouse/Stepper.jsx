import { LIMITS, adjust } from "@/lib/roundhouse-store";

/** One setting with buttons to lower and raise it. */
export default function Stepper({ setting, label, value, text }) {
  const { min, max } = LIMITS[setting];
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3 border-b border-[var(--st-line)] py-2">
      <span className="min-w-0 flex-1 text-[15px]">{label}</span>
      <button type="button" aria-label={`Less: ${label}`} disabled={value <= min} onClick={() => adjust(setting, -1)} className="st-hand st-button w-11 px-0 text-lg">−</button>
      <span role="status" className="w-14 text-center text-lg font-semibold tabular-nums">{text}</span>
      <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => adjust(setting, 1)} className="st-hand st-button w-11 px-0 text-lg">+</button>
    </div>
  );
}
