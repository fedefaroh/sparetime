import { useState } from "react";
import PixelWindowMark from "@/components/sparetime/PixelWindowMark";
import Rain from "@/components/sparetime/Rain";

/**
 * The home display: dark glass, slow faint rain, the mark, and a large
 * preview of the highlighted program (icon, name, one line). Activation stays
 * in the Program Library; the preview is information only.
 */
export default function HomeWorkspace({ program, rainFalling }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="st-display relative flex h-full min-h-0 flex-col overflow-hidden">
      <Rain falling={rainFalling} />
      <PixelWindowMark size={40} className="absolute left-4 top-4 h-8 w-8 text-[var(--st-display-text)] sm:left-6 sm:top-6 sm:h-10 sm:w-10" />
      {program ? (
        <div className="relative mt-auto flex min-w-0 flex-col gap-3 p-4 sm:gap-4 sm:p-8">
          <span
            className="flex h-[clamp(4.5rem,11vw,9rem)] w-[clamp(4.5rem,11vw,9rem)] items-center justify-center rounded-[var(--st-radius)] rounded-tr-[var(--st-radius-corner)] border-2 border-[var(--st-on-color)]"
            style={{ backgroundColor: program.color }}
          >
            {failed ? null : (
              <img
                key={program.id}
                src={program.icon}
                alt=""
                width={64}
                height={64}
                draggable={false}
                onError={() => setFailed(true)}
                className="h-1/2 w-1/2 [image-rendering:pixelated]"
              />
            )}
          </span>
          <h1 className="st-display-xl min-w-0 break-words text-[clamp(2rem,6vw,5rem)]">{program.name}</h1>
          <p className="max-w-[36ch] text-base text-[var(--st-display-text)] opacity-80">{program.description}</p>
        </div>
      ) : null}
    </div>
  );
}