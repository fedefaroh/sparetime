/** The question before deleting what was saved in an app. Keeping things as they are has the focus. */
export default function StoreConfirm({ label, question, action, onConfirm, onCancel }) {
  return (
    <div
      role="alertdialog"
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
      className="st-asking flex w-full flex-wrap items-center gap-2"
    >
      <p className="min-w-[14rem] flex-1">{question}</p>
      <button type="button" onClick={onConfirm} className="st-hand st-button">{action}</button>
      <button type="button" autoFocus onClick={onCancel} className="st-hand st-button">Keep it</button>
    </div>
  );
}
