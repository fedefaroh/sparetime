import { closedNote } from "@/lib/availability";
import { appVerb } from "@/lib/app-catalog";

/**
 * The one button an app has: Download until it's on this device, a bar while it comes, then Play
 * or Open. `getting` is the id of whatever is coming down now.
 */
export default function StoreGet({ program, installed, getting, onDownload, onOpen, primary = false, buttonRef }) {
  const closed = closedNote(program.id); // nothing to open for now
  if (closed) return <span className="st-get st-get-closed">{closed.label}</span>;
  const id = `action-${program.id}`;
  const coming = getting.includes(program.id);
  const verb = installed ? appVerb(program) : "Download";
  return (
    <button
      ref={buttonRef}
      type="button"
      id={id}
      aria-label={coming ? `Downloading ${program.name}` : `${verb} ${program.name}`}
      aria-disabled={coming}
      onClick={() => { if (!coming) (installed ? onOpen : onDownload)(program, id); }}
      className={`st-hand st-button st-get ${primary ? "st-button-primary" : ""} ${coming ? "st-get-coming" : ""}`}
    >
      {coming ? <span aria-hidden="true" className="st-get-bar" /> : verb}
    </button>
  );
}
