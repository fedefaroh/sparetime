import StoreConfirm from "@/components/sparetime/more/StoreConfirm";
import StoreGet from "@/components/sparetime/more/StoreGet";
import { useUninstall } from "@/components/sparetime/more/useUninstall";

/** One app in the App Store's list: its picture and name open its page, with Download or Play beside them, and a bin once it's here. */
export default function StoreRow({ program, installed, getting, onShow, onDownload, onOpen, onDelete }) {
  const { ask, confirm } = useUninstall(program, (gone) => {
    onDelete(gone);
    // The bin goes with it, so keep keyboard focus on the button beside it.
    requestAnimationFrame(() => document.getElementById(`action-${gone.id}`)?.focus({ preventScroll: true }));
  });
  const entryId = `entry-${program.id}`;
  if (confirm) return <li className="st-store-row"><StoreConfirm {...confirm} /></li>;
  return (
    <li className="st-store-row">
      <button type="button" id={entryId} aria-label={`About ${program.name}. ${program.blurb}`} onClick={() => onShow(program.id, entryId)} className="st-hand st-store-entry">
        <span className="st-store-picture"><img src={program.cover} alt="" width={640} height={480} loading="lazy" draggable={false} /></span>
        <span className="min-w-0">
          <span className="block text-[16px] font-semibold leading-tight">{program.name}</span>
          <span className="mt-1 block text-sm leading-snug text-[var(--st-ink-soft)]">{program.blurb}</span>
        </span>
      </button>
      <div className="st-store-do">
        <StoreGet program={program} installed={installed} getting={getting} onDownload={onDownload} onOpen={onOpen} />
        {installed ? (
          <button type="button" id={`delete-${program.id}`} aria-label={`Delete ${program.name}`} title="Delete" onClick={ask} className="st-hand st-store-bin">
            <svg viewBox="0 0 12 12" width="24" height="24" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M4 1h4v1h3v1H1V2h3zM2 4h8v7H2zM4 5v5h1V5zM7 5v5h1V5z" fillRule="evenodd" /></svg>
          </button>
        ) : null}
      </div>
    </li>
  );
}
