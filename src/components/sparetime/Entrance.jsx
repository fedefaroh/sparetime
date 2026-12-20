import PixelWindowMark from "@/components/sparetime/PixelWindowMark";

/**
 * First-visit entrance: the mark, the wordmark and one real button, on a field
 * that can be pressed anywhere. The visible button is the accessible control;
 * the surrounding surface is a convenience click target for the same action.
 */
export default function Entrance({ onEnter }) {
  return (
    <div
      className="st-stipple st-hand flex min-h-[100dvh] w-full flex-col items-center justify-center px-6 py-16 select-none"
      onClick={onEnter}
    >
      <div className="st-fade-in flex flex-col items-center text-center">
        <PixelWindowMark size={64} className="text-[var(--st-ink)]" />
        <h1 className="st-wordmark mt-7">Sparetime</h1>
        <button
          type="button"
          className="st-enter-button st-hand mt-10"
        >
          Press to enter
        </button>
      </div>
    </div>
  );
}