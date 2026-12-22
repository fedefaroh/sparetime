import { useRef } from "react";
import MotionSetting from "@/components/sparetime/MotionSetting";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";

/**
 * Window Test: a test bench for the shared frame, not a real program. Its text
 * and counter live in the shell provider, so they survive closing and reopening
 * within the same page session.
 */
export default function WindowTestProgram() {
  const { test, setTest, reduceMotion } = useSparetime();
  const closeProgram = useCloseProgram();
  const bodyRef = useRef(null);

  const scrollToTop = () => {
    bodyRef.current?.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const resetTest = () => {
    setTest({ count: 0, text: "" });
    bodyRef.current?.scrollTo({ top: 0, behavior: "auto" });
  };

  return (
    <ProgramWindow
      title="Window Test"
      bodyRef={bodyRef}
      onClose={closeProgram}
      menuItems={[
        { label: "Scroll to top", onSelect: scrollToTop },
        { label: "Reset test", onSelect: resetTest },
      ]}
      settings={<MotionSetting />}
    >
      <div className="mx-auto w-full max-w-[64ch]">
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
          Temporary development program
        </p>
        <h3 className="mt-3 text-[15px] font-semibold">Window Test</h3>

        <div className="mt-4 space-y-4 text-sm leading-relaxed">
          <p>
            This window is a test bench for the shared program frame. Every program in Sparetime
            opens in a frame like this one: a thin black border, a title on the left, and Menu,
            Settings and Close on the right.
          </p>
          <p>
            The body scrolls on its own. The title bar stays where it is, so Close is always within
            reach, even on a small phone with the on-screen keyboard open.
          </p>
          <p>
            Nothing here is stored between visits. Close the window, open it again, and the counter
            and the text you typed are still here, because the frame keeps the program's state for
            as long as the page is open. Reload the page and it starts over.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 border border-[var(--st-line)] bg-[var(--st-paper)] px-4 py-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]">
              Counter
            </p>
            <p className="mt-1 text-xl tabular-nums" aria-live="polite">
              {test.count}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTest((current) => ({ ...current, count: current.count + 1 }))}
            className="st-hand inline-flex min-h-[2.5rem] items-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75"
          >
            Increment
          </button>
        </div>

        <div className="mt-6 space-y-4 text-sm leading-relaxed">
          <p>
            Menu holds two actions: scroll to the top of this body, and reset the test. Reset clears
            the counter and the text field and returns the body to the top.
          </p>
          <p>
            Settings holds one option: reduce motion. It follows your system preference until you
            choose otherwise, and the choice is remembered in this browser when storage is
            available.
          </p>
          <p>
            The field below sits far enough down the page that reaching it takes a scroll. On a
            phone, opening the on-screen keyboard should keep the field in view and leave Close
            reachable.
          </p>
          <p>
            Selectable text keeps the ordinary text cursor, so you can still highlight a sentence
            here and there while the pixel hand stays on the controls.
          </p>
        </div>

        <div className="mt-10 border-t border-[var(--st-line)] pt-6">
          <label
            htmlFor="window-test-field"
            className="block text-xs uppercase tracking-[0.18em] text-[var(--st-ink-soft)]"
          >
            Test field
          </label>
          <textarea
            id="window-test-field"
            rows={5}
            value={test.text}
            onChange={(event) =>
              setTest((current) => ({ ...current, text: event.target.value }))
            }
            placeholder="Type here…"
            className="mt-3 w-full resize-y cursor-text border border-[var(--st-border-strong)] bg-[var(--st-field)] px-3 py-2 text-sm"
          />
          <p className="mt-2 text-xs text-[var(--st-ink-soft)]">{test.text.length} characters</p>
        </div>
      </div>
    </ProgramWindow>
  );
}