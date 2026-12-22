import { CAMERA_ERRORS, CAMERA_STATUS_TEXT, PRIVACY_NOTE } from "@/lib/camera-errors";

// On the dark viewfinder: the light outlined action, readable in both appearances.
const ACTION = "st-hand st-button st-button-display";
const PENDING = ["requesting", "starting", "switching"];

/**
 * What the viewfinder shows while there is no live picture: off (with the
 * privacy note and Enable camera), waiting, or an error with Try again. No
 * picture is ever invented here.
 */
export default function InactiveView({ camera, intro }) {
  const { status, error, reason } = camera;
  const startDefault = () => camera.start();

  if (PENDING.includes(status)) {
    return (
      <p role="status" className="relative px-6 py-8 text-center text-sm text-[var(--st-display-text)]">
        {CAMERA_STATUS_TEXT[status]}
      </p>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="relative flex max-w-sm flex-col items-center gap-4 px-6 py-8 text-center text-sm text-[var(--st-display-text)]">
        <p>{CAMERA_ERRORS[error] ?? CAMERA_ERRORS.failed}</p>
        {error !== "unsupported" ? (
          <button type="button" onClick={startDefault} className={ACTION}>
            Try again
          </button>
        ) : null}
      </div>
    );
  }

  const stopped = status === "stopped";
  return (
    <div className="relative flex max-w-sm flex-col items-center gap-4 px-6 py-8 text-center text-sm text-[var(--st-display-text)]">
      <p className="st-title text-lg">{stopped && reason === "hidden" ? CAMERA_STATUS_TEXT.hidden : CAMERA_STATUS_TEXT.idle}</p>
      {stopped ? null : <p className="leading-relaxed">{intro}</p>}
      <button type="button" onClick={startDefault} className={ACTION}>
        {stopped ? "Turn camera on" : "Enable camera"}
      </button>
      <p className="text-xs leading-relaxed opacity-80">{PRIVACY_NOTE}</p>
    </div>
  );
}