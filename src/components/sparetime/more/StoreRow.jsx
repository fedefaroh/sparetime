import ProgramGlyph from "@/components/sparetime/ProgramGlyph";
import StoreConfirm from "@/components/sparetime/more/StoreConfirm";
import { useUninstall } from "@/components/sparetime/more/useUninstall";
import { closedNote } from "@/lib/availability";

/**
 * One App Store row: the icon, name and caption open the app's page; the button
 * installs or opens it. `caption` replaces the usual one, and `idPrefix` keeps ids
 * unique when an app is listed twice on a page. With onUninstall (the Installed list) it can also be uninstalled.
 */
export default function StoreRow({ program, installed, onShow, onInstall, onOpen, onUninstall, caption, idPrefix = "" }) {
  const { ask, confirm } = useUninstall(program, onUninstall);
  const closed = closedNote(program.id); // nothing to install or open for now
  const actionId = `${idPrefix}action-${program.id}`;
  const entryId = `${idPrefix}entry-${program.id}`;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--st-line)] py-2">
      <button
        type="button"
        id={entryId}
        onClick={() => onShow(program.id, entryId)}
        className={`st-hand flex min-h-[var(--st-touch)] min-w-0 flex-1 items-center gap-3 rounded-[var(--st-radius)] p-2 text-left hover:bg-[var(--st-hover)] active:bg-[var(--st-pressed)] ${onUninstall ? "basis-[15rem]" : ""}`}
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-field)]">
          <ProgramGlyph program={program} size={32} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold leading-tight">{program.name}</span>
          <span className="mt-0.5 block text-sm text-[var(--st-ink-soft)]">{caption ?? program.blurb}</span>
        </span>
      </button>
      {confirm ? (
        <StoreConfirm {...confirm} />
      ) : (
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {closed ? <span className="px-2 text-sm text-[var(--st-ink-soft)]">{closed.label}</span> : <button
            type="button"
            id={actionId}
            aria-label={`${installed ? "Open" : "Install"} ${program.name}`}
            onClick={() => (installed ? onOpen(program.id, actionId) : onInstall(program))}
            className="st-hand st-button w-[5.5rem]"
          >
            {installed ? "Open" : "Install"}
          </button>}
          {onUninstall ? (
            <button type="button" id={`uninstall-${program.id}`} aria-label={`Uninstall ${program.name}`} onClick={ask} className="st-hand st-button">
              Uninstall
            </button>
          ) : null}
        </div>
      )}
    </li>
  );
}
