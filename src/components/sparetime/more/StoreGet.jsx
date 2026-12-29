import { useLayoutEffect, useRef } from "react";
import { useLettering } from "@/hooks/useLettering";
import { appVerb } from "@/lib/app-catalog";

/**
 * The one key an app has: Download until it's on this device, a bar while it comes, then Play
 * or Open. `getting` holds the ids of whatever is coming down now.
 */
export default function StoreGet({ program, installed, getting, onDownload, onOpen }) {
  const coming = getting.includes(program.id);
  const verb = installed ? appVerb(program) : "Download";
  const ref = useRef(null);
  useLettering(); // measured again once the letters have arrived
  useLayoutEffect(() => {
    const word = ref.current;
    if (!word) return;
    const key = word.parentElement;
    for (let width = 100; width >= 62; width -= 2) {
      word.style.fontStretch = `${width}%`;
      if (word.offsetWidth <= key.clientWidth - 10) return;
    }
  });
  return (
    <button
      type="button"
      id="store-get"
      aria-label={coming ? `Downloading ${program.name}` : `${verb} ${program.name}`}
      aria-disabled={coming}
      onClick={() => { if (!coming) (installed ? onOpen : onDownload)(program, "store-get"); }}
      className="st-hand st-button st-get"
    >
      {coming ? <span aria-hidden="true" className="st-get-bar" /> : <span ref={ref}>{verb}</span>}
    </button>
  );
}
