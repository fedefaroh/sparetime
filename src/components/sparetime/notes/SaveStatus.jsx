export default function SaveStatus({ status }) {
  if (status === "failed") {
    return (
      <p role="alert" className="text-xs text-[var(--st-ink)]">
        Could not be saved on this device. Your notes stay in this page only while it is open. Use
        Export to keep a copy.
      </p>
    );
  }
  if (status === "saved") {
    return (
      <p role="status" className="text-xs text-[var(--st-ink-soft)]">
        Saved on this device
      </p>
    );
  }
  return null;
}