/** The question before uninstalling an app or deleting its saved data. Keeping things as they are has the focus. */
export default function StoreConfirm({ label, question, action, onConfirm, onCancel }) {
  return (
    <div
      role="alertdialog"
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onCancel();
      }}
      className="flex w-full flex-wrap items-center gap-2 rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3"
    >
      <p className="min-w-[14rem] flex-1 text-sm">{question}</p>
      <button type="button" onClick={onConfirm} className="st-hand st-button">{action}</button>
      <button type="button" autoFocus onClick={onCancel} className="st-hand st-button">Keep it</button>
    </div>
  );
}
