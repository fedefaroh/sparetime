/** The thin status line at the bottom of the desktop. Decorative: hidden from screen readers. */
export default function DesktopStatus({ text }) {
  return (
    <footer
      aria-hidden="true"
      className="sticky bottom-0 border-t border-[var(--st-line)] bg-[var(--st-paper)] px-4 pt-1 text-xs leading-4 text-[var(--st-ink-soft)] sm:px-6"
      style={{ paddingBottom: "calc(0.25rem + env(safe-area-inset-bottom))" }}
    >
      {text}
    </footer>
  );
}