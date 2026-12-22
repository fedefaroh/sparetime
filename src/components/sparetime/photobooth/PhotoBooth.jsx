import { useRef } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Stage from "@/components/sparetime/photobooth/Stage";
import StripPreview from "@/components/sparetime/photobooth/StripPreview";
import BoothControls from "@/components/sparetime/photobooth/BoothControls";
import ReviewControls from "@/components/sparetime/camera/ReviewControls";
import { useCamera } from "@/hooks/useCamera";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { usePhotoBooth } from "@/hooks/usePhotoBooth";
import { usePhotoExport } from "@/hooks/usePhotoExport";
import { useStageSpace } from "@/hooks/useStageSpace";
import { BOOTH_SIDE_MIN, fitFrame } from "@/lib/camera-layout";

const ROW_SLOT_HEIGHT = 56;

/**
 * Photo Booth: preparation (viewfinder and an empty strip), the four-exposure
 * sequence (the strip fills as each photo is taken), then the finished strip.
 * Images live in memory only; the camera is released when the strip is done
 * and when the program closes.
 */
export default function PhotoBooth() {
  const closeProgram = useCloseProgram();
  const camera = useCamera({ facing: "user" });
  const canvasRef = useRef(null);
  const bodyRef = useRef(null);
  const belowRef = useRef(null);
  const booth = usePhotoBooth({ camera, canvasRef });
  const exporter = usePhotoExport();
  const space = useStageSpace(bodyRef, belowRef);
  const { strip, seq } = booth;

  const size = camera.frameSize;
  const ratio = size ? size.width / size.height : 3 / 4;
  const side = Boolean(space && space.width >= BOOTH_SIDE_MIN);
  // Beside the viewfinder the strip column takes about a quarter of its width.
  const box = fitFrame(side ? { width: (space.width - 40) / 1.25, height: space.height } : space, ratio);
  const columnSlotHeight = box ? Math.max(24, Math.floor((box.height - 30) / 4)) : 64;
  const slot = side
    ? { width: Math.floor(columnSlotHeight * ratio), height: columnSlotHeight }
    : { width: Math.floor(ROW_SLOT_HEIGHT * ratio), height: ROW_SLOT_HEIGHT };
  const preview = <StripPreview thumbs={booth.thumbs} slot={slot} column={side} current={seq && !seq.confirm ? seq.shot : 0} />;

  const retake = () => {
    exporter.reset();
    booth.retake();
  };
  const message = strip ? exporter.message : booth.notice;

  return (
    <ProgramWindow title="Photo Booth" onClose={closeProgram} bodyRef={bodyRef}>
      <div className="mx-auto flex w-full flex-col items-center gap-4">
        {/* Always mounted so a stream can attach; never shown directly. */}
        <video ref={camera.videoRef} playsInline muted className="pointer-events-none absolute h-px w-px opacity-0" />

        {strip ? (
          <img
            src={strip.url}
            alt="Your photo strip"
            style={{ maxHeight: space ? Math.max(240, space.height) : "calc(100dvh - 12rem)" }}
            className="block h-auto w-auto max-w-full border border-[var(--st-line)] [image-rendering:pixelated]"
          />
        ) : (
          <div className="flex max-w-full items-start justify-center gap-6">
            <Stage camera={camera} canvasRef={canvasRef} box={box} ratio={ratio} seq={seq} />
            {side ? preview : null}
          </div>
        )}

        <div ref={belowRef} className="flex w-full flex-col items-center gap-3">
          {!strip && !side ? preview : null}
          {strip ? (
            <ReviewControls
              saveLabel="Save strip"
              saving={exporter.saving}
              onSave={() => exporter.save(strip.canvas, "strip", "strip")}
              onRetake={retake}
            />
          ) : camera.status === "live" ? (
            <BoothControls camera={camera} booth={booth} />
          ) : null}
          {message ? (
            <p role="status" className="max-w-md text-center text-sm text-[var(--st-ink-soft)]">
              {message}
            </p>
          ) : null}
          <p role="status" className="sr-only">
            {booth.announcement}
          </p>
        </div>
      </div>
    </ProgramWindow>
  );
}