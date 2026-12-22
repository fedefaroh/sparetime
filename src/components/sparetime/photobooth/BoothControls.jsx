import DeviceSelect from "@/components/sparetime/camera/DeviceSelect";

const PRIMARY = "st-hand st-button st-button-primary min-h-[3.25rem] px-7 text-base";
const QUIET = "st-hand st-button st-button-quiet";

/** Live booth controls: Start strip (or Cancel during the sequence), camera choice, Camera off. */
export default function BoothControls({ camera, booth }) {
  if (booth.seq) {
    return (
      <button type="button" onClick={booth.cancel} className={PRIMARY}>
        Cancel strip
      </button>
    );
  }
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button type="button" onClick={booth.start} disabled={!camera.frameReady} className={PRIMARY}>
        Start strip
      </button>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <DeviceSelect devices={camera.devices} deviceId={camera.deviceId} onSelect={camera.selectDevice} />
        <button type="button" onClick={() => camera.stop("user")} className={QUIET}>
          Camera off
        </button>
      </div>
    </div>
  );
}