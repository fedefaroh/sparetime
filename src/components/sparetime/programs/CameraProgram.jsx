import { useRef } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import ViewfinderBox from "@/components/sparetime/camera/ViewfinderBox";
import LiveView from "@/components/sparetime/camera/LiveView";
import InactiveView from "@/components/sparetime/camera/InactiveView";
import CameraControls from "@/components/sparetime/camera/CameraControls";
import ReviewControls from "@/components/sparetime/camera/ReviewControls";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useCamera } from "@/hooks/useCamera";
import { useCameraCapture } from "@/hooks/useCameraCapture";
import { usePhotoExport } from "@/hooks/usePhotoExport";
import { useStageSpace } from "@/hooks/useStageSpace";
import { fitFrame } from "@/lib/camera-layout";

/**
 * Camera: one black-and-white, pixel-dithered photo at a time, made only on
 * this device. The camera starts from a press, is released while a photo is
 * reviewed (the photo stays even if the camera is lost) and when the program
 * closes. Nothing is kept unless the visitor downloads it.
 */
export default function CameraProgram() {
  const closeProgram = useCloseProgram();
  const camera = useCamera();
  const canvasRef = useRef(null);
  const bodyRef = useRef(null);
  const belowRef = useRef(null);
  const capture = useCameraCapture({ camera, canvasRef });
  const exporter = usePhotoExport();
  const space = useStageSpace(bodyRef, belowRef);

  const { photo } = capture;
  const size = photo ? photo.canvas : camera.frameSize;
  const ratio = size ? size.width / size.height : 4 / 3;
  const box = fitFrame(space, ratio);
  const live = !photo && camera.status === "live";
  const message = photo ? exporter.message : capture.notice;

  const retake = () => {
    exporter.reset();
    capture.retake();
  };

  return (
    <ProgramWindow title="Camera" onClose={closeProgram} bodyRef={bodyRef}>
      <div className="mx-auto flex w-full flex-col items-center gap-4">
        {/* Always mounted so a stream can attach; never shown directly. */}
        <video ref={camera.videoRef} playsInline muted className="pointer-events-none absolute h-px w-px opacity-0" />

        <ViewfinderBox size={box} ratio={ratio} inactive={!photo && !live}>
          {photo ? (
            <img src={photo.url} alt="Captured photo" className="block h-full w-full [image-rendering:pixelated]" />
          ) : live ? (
            <LiveView camera={camera} canvasRef={canvasRef} count={capture.count} />
          ) : (
            <InactiveView camera={camera} intro="Take a black-and-white, pixel-dithered photo." />
          )}
        </ViewfinderBox>

        <div ref={belowRef} className="flex w-full flex-col items-center gap-3">
          {photo ? (
            <ReviewControls
              saveLabel="Save photo"
              saving={exporter.saving}
              onSave={() => exporter.save(photo.canvas, "photo", "photo")}
              onRetake={retake}
            />
          ) : live ? (
            <CameraControls camera={camera} capture={capture} />
          ) : null}
          {message ? (
            <p role="status" className="text-center text-sm text-[var(--st-ink-soft)]">
              {message}
            </p>
          ) : null}
          <p role="status" className="sr-only">
            {capture.announcement}
          </p>
        </div>
      </div>
    </ProgramWindow>
  );
}