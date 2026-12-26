import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useProgramReset } from "@/components/sparetime/ProgramReset";
import { ResetOverProgram } from "@/components/sparetime/ResetQuestion";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { AWAY_EVENT } from "@/hooks/useGameLoop";
import { acceptWindowAction, panelPlacement } from "@/lib/window-geometry";
import { getTabStops, tabDestination } from "@/lib/window-focus";

const CHROME_BUTTON = "st-hand st-button st-button-chrome";

/**
 * The shared program frame inside the Workspace. The program is part of the
 * environment, not a page-covering modal: a labelled region in the
 * Workspace's main landmark, with a neutral 44px title bar (Phase 1F), Menu /
 * Settings / Close in the same places, and a body that scrolls inside itself. Genuine nested dialogs keep their own focus trap, and Escape
 * closes the program only when nothing inside has already used it.
 */
export default function ProgramWindow({
  title,
  menuItems: ownItems = [],
  settings,
  bodyRef,
  onClose,
  flush = false,
  desktopWidth = "46rem",
  children,
}) {
  const { reduceMotion } = useSparetime();
  const resettable = useProgramReset();
  const [asking, setAsking] = useState(false); // the question before a reset
  const menuItems = resettable ? [...ownItems, { label: `Reset ${title}`, onSelect: () => setAsking(true) }] : ownItems;
  const titleId = useId();
  const shellRef = useRef(null);
  const frameRef = useRef(null);
  const titleRef = useRef(null);
  const titleBarRef = useRef(null);
  const panelRef = useRef(null);
  const lastClose = useRef(null);
  // Observe the frame, not the browser viewport. Use the unscrolled width,
  // capped at the content width, so a scrollbar cannot flip breakpoints.
  useEffect(() => {
    const frame = frameRef.current;
    const body = frame?.querySelector(".st-window-body");
    if (!body) return;
    const update = () => {
      const style = getComputedStyle(body);
      const full = frame.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const content = body.querySelector(":scope > [data-window-content]");
      // Stage and Pocket content is capped at "100%", which is the full width, not 100 pixels.
      const cap = content ? getComputedStyle(content).maxWidth : "none";
      const width = cap.endsWith("px") ? Math.min(full, parseFloat(cap)) : full;
      body.dataset.windowWide = String(width >= 560);
      body.dataset.windowMid = String(width >= 480);
      body.dataset.windowNotes = String(width >= 600);
    };
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    window.addEventListener("resize", update);
    update();
    return () => { observer.disconnect(); window.removeEventListener("resize", update); };
  }, []);
  const panelId = useId();
  const [placement, setPlacement] = useState({ upward: false, maxHeight: 240 });
  const menuTriggerRef = useRef(null);
  const settingsTriggerRef = useRef(null);
  const [panel, setPanel] = useState(null);

  // Opening a program moves focus to its title (never straight into a text
  // field), unless the program already placed focus inside itself.
  useEffect(() => {
    const shell = shellRef.current;
    if (shell && !shell.contains(document.activeElement)) titleRef.current?.focus({ preventScroll: true });
  }, []);

  // When a nested dialog or transient control unmounts and focus falls to the
  // page, bring it back into the program (the open nested dialog first).
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const observer = new MutationObserver(() => {
      if (!shell.isConnected || document.activeElement !== document.body) return;
      const dialog = Array.from(shell.querySelectorAll('[role="dialog"][aria-modal="true"]')).at(-1);
      if (dialog) (getTabStops(dialog)[0] ?? dialog).focus({ preventScroll: true });
      else titleRef.current?.focus({ preventScroll: true });
    });
    observer.observe(shell, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const requestClose = () => {
    const now = performance.now();
    if (!acceptWindowAction(lastClose.current, now)) return;
    lastClose.current = now;
    onClose();
  };

  const closePanel = useCallback(() => {
    const current = panel;
    if (!current) return;
    setPanel(null);
    (current === "menu" ? menuTriggerRef : settingsTriggerRef).current?.focus({ preventScroll: true });
  }, [panel]);

  const togglePanel = (name) => {
    if (panel === name) {
      closePanel();
      return;
    }
    window.dispatchEvent(new Event(AWAY_EVENT));
    setPanel(name);
  };

  // Opening a panel puts focus on its first control.
  useEffect(() => {
    if (!panel) return;
    const first = panelRef.current && getTabStops(panelRef.current)[0];
    first?.focus({ preventScroll: true });
  }, [panel]);

  useEffect(() => {
    if (!panel) return;
    const update = () => {
      if (!titleBarRef.current || !shellRef.current) return;
      setPlacement(panelPlacement(titleBarRef.current.getBoundingClientRect(), shellRef.current.getBoundingClientRect()));
    };
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [panel]);

  // A press outside the panel (and its trigger) closes it.
  useEffect(() => {
    if (!panel) return;
    const onPointerDown = (event) => {
      if (panelRef.current?.contains(event.target)) return;
      if (menuTriggerRef.current?.contains(event.target)) return;
      if (settingsTriggerRef.current?.contains(event.target)) return;
      setPanel(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [panel]);

  const handleKeyDown = (event) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    const nested = Array.from(shellRef.current.querySelectorAll('[role="dialog"][aria-modal="true"]')).at(-1);
    if (event.key === "Escape") {
      // A nested program dialog owns Escape; never close the entire program.
      if (nested || event.repeat) return;
      event.preventDefault();
      event.stopPropagation();
      if (panel) closePanel();
      else requestClose();
      return;
    }
    // Only genuine nested dialogs trap Tab; the program itself does not.
    if (event.key !== "Tab" || !nested) return;
    const destination = tabDestination(getTabStops(nested), document.activeElement, event.shiftKey, nested);
    if (destination) {
      event.preventDefault();
      destination.focus();
    }
  };

  return (
    <section
      ref={shellRef}
      data-sparetime-program-window
      data-window-program={title}
      aria-labelledby={titleId}
      onKeyDown={handleKeyDown}
      data-reduce-motion={String(reduceMotion)}
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div ref={frameRef} className="st-program-frame st-draw">
        <div ref={titleBarRef} data-window-titlebar className="st-program-titlebar">
          <h2 id={titleId} ref={titleRef} tabIndex={-1} className="st-title min-w-0 truncate px-1 text-[16px] outline-none decoration-[var(--st-border-strong)] underline-offset-4 focus-visible:underline sm:text-[17px]">
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-1.5">
            {menuItems.length > 0 ? (
              <button
                ref={menuTriggerRef}
                type="button"
                aria-controls={panel === "menu" ? panelId : undefined}
                aria-expanded={panel === "menu"}
                onClick={() => togglePanel("menu")}
                className={CHROME_BUTTON}
              >
                Menu
              </button>
            ) : null}
            {settings ? (
              <button
                ref={settingsTriggerRef}
                type="button"
                aria-controls={panel === "settings" ? panelId : undefined}
                aria-expanded={panel === "settings"}
                onClick={() => togglePanel("settings")}
                className={CHROME_BUTTON}
              >
                Settings
              </button>
            ) : null}
            <button type="button" onClick={requestClose} className={CHROME_BUTTON}>
              Close
            </button>
          </div>

          {panel ? (
            <div
              ref={panelRef}
              id={panelId}
              data-window-panel
              style={{ maxHeight: placement.maxHeight, ...(placement.upward ? { bottom: "calc(100% + 4px)" } : { top: "calc(100% + 4px)" }) }}
              className="st-panel absolute right-2 z-20 w-60 max-w-[calc(100%_-_1rem)] overflow-y-auto overscroll-contain"
            >
              {panel === "menu" ? (
                <ul className="p-1">
                  {menuItems.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => {
                          closePanel();
                          item.onSelect();
                        }}
                        className="st-hand st-menu-item block w-full rounded-[6px] px-3 py-2 text-left text-[15px] hover:bg-[var(--st-hover)] active:bg-[var(--st-pressed)]"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                settings
              )}
            </div>
          ) : null}
        </div>

        {resettable?.outcome ? (
          <p role="status" className={resettable.outcome === "failed" ? "border-b border-[var(--st-line)] px-3 py-2 text-sm" : "sr-only"}>
            {resettable.outcome === "failed" ? `${title} couldn’t be reset on this device.` : `${title} was reset.`}
          </p>
        ) : null}
        {asking ? (
          <ResetOverProgram
            id={resettable.programId}
            name={title}
            onReset={resettable.reset}
            onKeep={() => {
              setAsking(false);
              menuTriggerRef.current?.focus({ preventScroll: true });
            }}
          />
        ) : null}

        <div
          ref={bodyRef}
          className={
            flush
              ? "st-window-body relative min-h-0 flex-1 overflow-hidden"
              : "st-window-body flex min-h-0 min-w-0 flex-1 flex-col overflow-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6"
          }
        >
          {flush ? (
            children
          ) : (
            // Each workspace layout sets the content width (see index.css); a program's own
            // desktopWidth is the fallback.
            <div data-window-content className="st-window-content mx-auto w-full min-w-0" style={{ "--st-content-fallback": `calc(${desktopWidth} - 3rem)` }}>
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}