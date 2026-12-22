const PRIMARY = "st-hand st-button st-button-primary min-h-[3.25rem] px-7 text-base";
const QUIET = "st-hand st-button min-h-[3.25rem]";

/** After a capture: Save (download the PNG) and Retake (restart the camera). */
export default function ReviewControls({ saveLabel, onSave, saving, onRetake }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <button type="button" onClick={onSave} disabled={saving} className={PRIMARY}>
        {saving ? "Preparing…" : saveLabel}
      </button>
      <button type="button" onClick={onRetake} className={QUIET}>
        Retake
      </button>
    </div>
  );
}