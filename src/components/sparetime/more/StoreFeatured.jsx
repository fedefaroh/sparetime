import ProgramGlyph from "@/components/sparetime/ProgramGlyph";

/** The one app the App Store's front page puts forward, with its picture. */
export default function StoreFeatured({ program, installed, onShow, onInstall, onOpen }) {
  return (
    <section aria-label="Featured app" className="overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-surface-2)]">
      <div className="grid window-wide:grid-cols-2">
        <div className="flex flex-col items-start justify-center gap-3 p-5">
          <p className="text-sm font-semibold text-[var(--st-ink-soft)]">Featured</p>
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--st-radius-lg)] border border-[var(--st-line)] bg-[var(--st-field)]">
              <ProgramGlyph program={program} size={32} />
            </span>
            <h3 className="font-display text-[1.6rem] leading-tight">{program.name}</h3>
          </div>
          <p className="text-[15px]">{program.details[0]}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              id={`featured-action-${program.id}`}
              aria-label={`${installed ? "Open" : "Install"} ${program.name}`}
              onClick={() => (installed ? onOpen(program.id, `featured-action-${program.id}`) : onInstall(program))}
              className="st-hand st-button st-button-primary min-w-[6.5rem]"
            >
              {installed ? "Open" : "Install"}
            </button>
            <button type="button" id={`featured-entry-${program.id}`} aria-label={`About ${program.name}`} onClick={() => onShow(program.id, `featured-entry-${program.id}`)} className="st-hand st-button">
              About
            </button>
          </div>
        </div>
        <img
          src={program.screenshot}
          alt=""
          width={1072}
          height={670}
          draggable={false}
          className="block h-full max-h-[18rem] w-full border-t border-[var(--st-line)] object-cover object-left-top"
        />
      </div>
    </section>
  );
}
