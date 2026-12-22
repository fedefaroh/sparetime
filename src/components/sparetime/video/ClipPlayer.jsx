import { useEffect, useRef, useState } from "react";
import { SOURCES, SWITCH_GRACE, acquirePlayback, releasePlayback } from "@/lib/playback";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/**
 * The single player. Nothing plays until the visitor presses Play. It tells the
 * playback coordinator when sound actually starts and stops; leaving the clip
 * stops it and keeps Radio quiet for a short grace so switching never blips it.
 */
export default function ClipPlayer({ clip, onBack }) {
  const videoRef = useRef(null);
  const headingRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    headingRef.current?.focus({ preventScroll: true });
    return () => {
      video?.pause();
      releasePlayback(SOURCES.video, SWITCH_GRACE);
    };
  }, []);

  const release = () => releasePlayback(SOURCES.video);

  return (
    <article className="mx-auto w-full max-w-[60rem] space-y-4">
      <button type="button" onClick={onBack} className={BUTTON}>
        &larr; All clips
      </button>

      <header>
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-[1.25rem] leading-tight outline-none">
          {clip.title}
        </h3>
        <p className="mt-1 text-sm text-[var(--st-ink-soft)]">{clip.blurb}</p>
      </header>

      {failed ? (
        <p role="alert" className="border border-[var(--st-border-strong)] p-4 text-sm">
          This clip could not be loaded. Go back to all clips and choose another.
        </p>
      ) : (
        <video
          ref={videoRef}
          src={clip.src}
          controls
          playsInline
          preload="metadata"
          aria-label={`${clip.title}, video`}
          className="aspect-video w-full border border-[var(--st-border-strong)] bg-black grayscale"
          onPlay={() => acquirePlayback(SOURCES.video)}
          onPause={(event) => {
            if (!event.currentTarget.ended) release();
          }}
          onEnded={release}
          onError={() => {
            setFailed(true);
            release();
          }}
        />
      )}

      {clip.status === "test" ? (
        <p className="text-xs text-[var(--st-ink-soft)]">
          Test clip: placeholder footage, not the final recording.
        </p>
      ) : null}

      <section aria-labelledby="transcript-heading" className="space-y-2 border-t border-[var(--st-line)] pt-3">
        <h4 id="transcript-heading" className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
          Transcript
        </h4>
        <div className="space-y-2 text-sm leading-relaxed">
          {clip.transcript.map((line, index) => (
            <p key={index}>
              {line.who ? <strong>{line.who}: </strong> : null}
              {line.text}
            </p>
          ))}
        </div>
      </section>
    </article>
  );
}