import SelfTimerControl from "@/components/sparetime/camera/SelfTimerControl";
import DeviceSelect from "@/components/sparetime/camera/DeviceSelect";

const PRIMARY = "st-hand st-button st-button-primary min-h-[3.25rem] px-7 text-base";
const QUIET = "st-hand st-button st-button-quiet";

/** Live controls: Take photo (or Cancel timer), self-timer, camera choice, Camera off. */
export default function CameraControls({ camera, capture }) {
  const counting = capture.count !== null;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      {counting ? (
        <button type="button" onClick={() => capture.cancelTimer()} className={PRIMARY}>
          Cancel timer
        </button>
      ) : (
        <button type="button" onClick={capture.take} disabled={!camera.frameReady} className={PRIMARY}>
          Take photo
        </button>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <SelfTimerControl value={capture.timer} onChange={capture.setTimer} disabled={counting} />
        <DeviceSelect devices={camera.devices} deviceId={camera.deviceId} onSelect={camera.selectDevice} disabled={counting} />
        <button type="button" onClick={() => camera.stop("user")} className={QUIET}>
          Camera off
        </button>
      </div>
    </div>
  );
}