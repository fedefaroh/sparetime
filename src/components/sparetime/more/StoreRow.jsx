import ProgramGlyph from "@/components/sparetime/ProgramGlyph";

/** One App Store row: the icon, name and caption open the app's page; the button installs or opens it. */
export default function StoreRow({ program, installed, onShow, onInstall, onOpen }) {
  return (
    <li className="flex items-center gap-3 border-b border-[var(--st-line)] py-2 last:border-b-0">
      <button
        type="button"
        id={`entry-${program.id}`}
        onClick={() => onShow(program.id)}
        className="st-hand flex min-h-[var(--st-touch)] min-w-0 flex-1 items-center gap-3 rounded-[var(--st-radius)] p-2 text-left hover:bg-[var(--st-hover)] active:bg-[var(--st-pressed)]"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-field)]">
          <ProgramGlyph program={program} size={32} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold leading-tight">{program.name}</span>
          <span className="mt-0.5 block text-sm text-[var(--st-ink-soft)]">{program.blurb}</span>
        </span>
      </button>
      <button
        type="button"
        id={`action-${program.id}`}
        aria-label={`${installed ? "Open" : "Install"} ${program.name}`}
        onClick={() => (installed ? onOpen(program.id, `action-${program.id}`) : onInstall(program))}
        className="st-hand st-button w-[5.5rem] shrink-0"
      >
        {installed ? "Open" : "Install"}
      </button>
    </li>
  );
}
