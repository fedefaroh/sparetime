/** "on Saturday, December 27, at 8:30 AM" */
export const whenText = (at) => `on ${new Date(at).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(" at ", ", at ")}`;

/** "Today, 8:30 AM", "Yesterday" or "December 12" */
export function dayText(at) {
  const day = new Date(at);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return `Today, ${day.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
  return days === 1 ? "Yesterday" : day.toLocaleDateString(undefined, { month: "long", day: "numeric" });
}

/** How a car or a road was before you last saved it, to go back to. `picture` draws a version from its plan. */
export default function Earlier({ name, versions, picture, onChoose }) {
  return (
    <div className="space-y-2 border-t border-[var(--st-line)] pt-4">
      <h3 className="text-[15px] font-semibold">Earlier versions</h3>
      <p className="text-[15px] text-[var(--st-ink-soft)]">{name} is kept as it was each time you save something new.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {versions.map((version) => (
          <li key={version.at}>
            <button type="button" onClick={() => onChoose(version)} className="st-hand flex w-full items-center gap-3 rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] p-1.5 pr-3 text-left hover:bg-[var(--st-hover)]">
              <span className="w-24 shrink-0">{picture(version.plan)}</span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">Go back to this</span>
                <span className="block text-[var(--st-ink-soft)]">As it was {whenText(version.at)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
