import Viewfinder from "@/components/sparetime/camera/Viewfinder";
import { SHOTS } from "@/hooks/usePhotoBooth";

const LABEL = "border border-[var(--st-ink)] bg-[var(--st-surface)] px-3 py-1 font-display";

/** The live view with the countdown laid over it (interface only, never in the photos). */
export default function Stage({ camera, canvasRef, size, onSize, seq, thumbs }) {
  const ratio = size ? size.width / size.height : 3 / 4;
  const stageStyle = {
    aspectRatio: `${size?.width ?? 3} / ${size?.height ?? 4}`,
    width: `min(100%, calc((100dvh - 18rem) * ${ratio}))`,
  };
  const text = seq
    ? seq.confirm
      ? `Shot ${seq.shot} of ${SHOTS} captured`
      : `Shot ${seq.shot} of ${SHOTS}. ${seq.count}`
    : "";

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div style={stageStyle} className="relative border border-[var(--st-ink)] bg-[var(--st-ink)]">
        <Viewfinder
          videoRef={camera.videoRef}
          canvasRef={canvasRef}
          running
          mirrored={camera.mirrored}
          onSize={onSize}
        />
        {seq ? (
          <div className="absolute inset-0 flex flex-col items-center justify-between p-2">
            <span className={`${LABEL} text-[0.8125rem]`}>
              {seq.confirm ? `Shot ${seq.shot} captured` : `Shot ${seq.shot} of ${SHOTS}`}
            </span>
            {seq.confirm ? null : <span className={`${LABEL} text-[3rem] leading-none`}>{seq.count}</span>}
            <span />
          </div>
        ) : null}
      </div>
      <p role="status" className="sr-only">
        {text}
      </p>
      {seq ? (
        <ul className="flex gap-2" aria-label="Photos taken">
          {Array.from({ length: SHOTS }, (_, i) => (
            <li
              key={i}
              className="h-12 w-9 border border-[var(--st-ink)] bg-[var(--st-surface)]"
            >
              {thumbs[i] ? (
                <img src={thumbs[i]} alt={`Shot ${i + 1}`} className="h-full w-full object-cover [image-rendering:pixelated]" />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}