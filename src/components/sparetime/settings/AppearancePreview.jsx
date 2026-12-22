// A small picture of the environment in one appearance: the header, the
// Program Library with a selected row and the dark home display. The palette
// comes from the same tokens the environment uses (.st-appearance-light /
// .st-appearance-dark in index.css).
function Mini({ tone }) {
  return (
    <span className={`st-appearance-${tone} flex h-12 flex-1 flex-col bg-[var(--st-nav)]`}>
      <span className="h-2 shrink-0 border-b border-[var(--st-line)]" />
      <span className="flex min-h-0 flex-1">
        <span className="flex w-2/5 flex-col gap-[3px] border-r border-[var(--st-line)] p-1">
          <span className="h-1 rounded-[1px] bg-[var(--st-selected)]" />
          <span className="h-1 w-3/4 rounded-[1px] bg-[var(--st-border-strong)]" />
          <span className="h-1 w-2/3 rounded-[1px] bg-[var(--st-border-strong)]" />
        </span>
        <span className="flex-1 bg-[var(--st-display)]" />
      </span>
    </span>
  );
}

export default function AppearancePreview({ kind }) {
  return (
    <span aria-hidden="true" className="flex overflow-hidden rounded-[var(--st-radius-sm)] border border-[var(--st-line)]">
      {kind === "system" ? (
        <>
          <Mini tone="light" />
          <Mini tone="dark" />
        </>
      ) : (
        <Mini tone={kind} />
      )}
    </span>
  );
}