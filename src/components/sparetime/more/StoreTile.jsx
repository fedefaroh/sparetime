import { closedNote } from "@/lib/availability";
import { appVerb } from "@/lib/app-catalog";

/**
 * One app on the App Store's wall. Its picture and its button both open it at once, adding it to
 * the person's programs if it isn't there; its name opens its page.
 */
export default function StoreTile({ program, onShow, onStart }) {
  const closed = closedNote(program.id); // nothing to open for now
  const actionId = `action-${program.id}`;
  const entryId = `entry-${program.id}`;
  const start = () => (closed ? onShow(program.id, entryId) : onStart(program, actionId));
  return (
    <li className="flex min-w-0 flex-col">
      {/* The button below does the same, so this one is left out of the keyboard's and screen readers' way. */}
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={start} className="st-hand st-store-picture">
        <img src={program.screenshot} alt="" width={1072} height={670} draggable={false} />
      </button>
      <div className="flex items-start justify-between gap-1 pt-1">
        <button type="button" id={entryId} aria-label={`About ${program.name}`} onClick={() => onShow(program.id, entryId)} className="st-hand st-store-name">
          {program.name}
        </button>
        {closed ? (
          <span className="py-3 text-sm text-[var(--st-ink-soft)]">{closed.label}</span>
        ) : (
          <button type="button" id={actionId} aria-label={`${appVerb(program)} ${program.name}`} onClick={start} className="st-hand st-button shrink-0">
            {appVerb(program)}
          </button>
        )}
      </div>
    </li>
  );
}
