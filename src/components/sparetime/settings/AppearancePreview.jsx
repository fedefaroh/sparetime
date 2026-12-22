// A small picture of the environment in one appearance: casing, the dark
// display and four category tiles. The palette comes from the same tokens the
// machine uses (.st-appearance-light / .st-appearance-dark in index.css).
function Mini({ tone }) {
  return (
    <span className={`st-appearance-${tone} flex h-12 flex-1 gap-1 bg-[var(--st-casing)] p-1`}>
      <span className="flex-1 rounded-[3px] bg-[var(--st-display)]" />
      <span className="grid w-2/5 grid-cols-2 gap-0.5">
        <span className="rounded-[2px] border border-[var(--st-outline-color)] bg-[var(--st-cat-everyday)]" />
        <span className="rounded-[2px] border border-[var(--st-outline-color)] bg-[var(--st-cat-make)]" />
        <span className="rounded-[2px] border border-[var(--st-outline-color)] bg-[var(--st-cat-play)]" />
        <span className="rounded-[2px] border border-[var(--st-outline-color)] bg-[var(--st-cat-listen)]" />
      </span>
    </span>
  );
}

export default function AppearancePreview({ kind }) {
  return (
    <span aria-hidden="true" className="flex overflow-hidden rounded-[6px] border border-[var(--st-line)]">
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