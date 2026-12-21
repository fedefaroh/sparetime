import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";

import WindowResizeHandles from "@/components/sparetime/WindowResizeHandles";
import { windowProfile } from "@/lib/window-resize";
import useWindowMovement from "@/hooks/useWindowMovement";
import { acceptWindowAction, panelPlacement } from "@/lib/window-geometry";
import { getTabStops, tabDestination } from "@/lib/window-focus";

const CHROME_BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-transparent px-2.5 text-[13px] tracking-wide hover:border-[var(--st-ink)] hover:bg-[var(--st-paper-deep)] active:translate-y-px sm:min-h-[2.25rem]";

/**
 * The shared program frame. Every program gets the same title bar, the same
 * Menu / Settings / Close positions, an independently scrolling body and the
 * same focus and Escape rules.
 */
export default function ProgramWindow({
  title,
  menuItems = [],
  settings,
  bodyRef,
  onClose,
  flush = false,
  desktopWidth = "46rem",
  children,
}) {
  const { reduceMotion } = useSparetime();
  // On-screen keyboard: shrink the window to the visible viewport so the title
  // bar (and Close) and the typing field stay on screen.
  const [keyboardBox, setKeyboardBox] = useState(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const next = viewport.height < window.innerHeight - 80
        ? { height: viewport.height, top: viewport.offsetTop }
        : null;
      setKeyboardBox((current) => current?.height === next?.height && current?.top === next?.top ? current : next);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  const titleId = useId();
  const shellRef = useRef(null);
  const viewportRef = useRef(null);
  const titleBarRef = useRef(null);
  const panelRef = useRef(null);
  const lastClose = useRef(null);
  const movement = useWindowMovement(shellRef, viewportRef, keyboardBox, windowProfile(title));
  // Observe the frame, not the browser viewport. Use the unscrolled content
  // width to avoid breakpoint oscillation when a vertical scrollbar appears.
  useEffect(() => {
    const shell = shellRef.current;
    const body = shell?.querySelector(".st-window-body");
    if (!body) return;
    const update = () => {
      const style = getComputedStyle(body);
      const width = shell.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      body.dataset.windowWide = String(width >= 560);
      body.dataset.windowMid = String(width >= 480);
      body.dataset.windowNotes = String(width >= 600);
    };
    const observer = new ResizeObserver(update);
    observer.observe(shell);
    window.addEventListener("resize", update);
    update();
    return () => { observer.disconnect(); window.removeEventListener("resize", update); };
  }, []);
  const panelId = useId();
  const [placement, setPlacement] = useState({ upward: false, maxHeight: 240 });
  const menuTriggerRef = useRef(null);
  const settingsTriggerRef = useRef(null);
  const [panel, setPanel] = useState(null);

  // Freeze the desktop behind the window: no scroll, no pointer or keyboard input.
  useEffect(() => {
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    return () => {
      Object.assign(body.style, previous);
      window.scrollTo(0, scrollY);
    };
  }, []);

  // Respect an intentional child autofocus; otherwise announce the dialog.
  // Recover focus when a transient panel, game control or nested dialog unmounts.
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    if (!shell.contains(document.activeElement)) shell.focus({ preventScroll: true });
    let lastOuterFocus = null;
    const remember = (event) => {
      if (event.target.closest('[role="dialog"]') === shell) lastOuterFocus = event.target;
    };
    const observer = new MutationObserver(() => {
      if (!shell.isConnected || document.activeElement !== document.body) return;
      const dialog = Array.from(shell.querySelectorAll('[role="dialog"][aria-modal="true"]')).at(-1);
      if (dialog) (getTabStops(dialog)[0] ?? dialog).focus({ preventScroll: true });
      else if (lastOuterFocus?.isConnected && getTabStops(shell).includes(lastOuterFocus)) lastOuterFocus.focus({ preventScroll: true });
      else shell.focus({ preventScroll: true });
    });
    shell.addEventListener("focusin", remember);
    observer.observe(shell, { childList: true, subtree: true });
    return () => { observer.disconnect(); shell.removeEventListener("focusin", remember); };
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
      if (!titleBarRef.current || !viewportRef.current) return;
      setPlacement(panelPlacement(titleBarRef.current.getBoundingClientRect(), viewportRef.current.getBoundingClientRect()));
    };
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [panel, movement.offset, movement.box, keyboardBox]);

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
    const shell = shellRef.current;
    const nested = Array.from(shell.querySelectorAll('[role="dialog"][aria-modal="true"]')).at(-1);
    if (!nested && !panel && !event.target.closest("input, textarea, select, [contenteditable], [role=application]") && movement.keyboardResize(event)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape") {
      // A nested program dialog owns Escape; never close the entire program.
      if (nested || event.repeat) return;
      event.preventDefault();
      event.stopPropagation();
      if (panel) closePanel();
      else requestClose();
      return;
    }
    if (event.key !== "Tab") return;
    const scope = nested ?? shell;
    const destination = tabDestination(getTabStops(scope), document.activeElement, event.shiftKey, scope);
    if (destination) {
      event.preventDefault();
      destination.focus();
    }
  };

  return (
    <div
      ref={viewportRef}
      className="fixed inset-0 z-50 flex h-[100dvh] w-full items-stretch justify-center sm:items-center sm:p-6"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        ...(keyboardBox ? { top: keyboardBox.top, height: keyboardBox.height } : {}),
      }}
    >
      <div
        ref={shellRef}
        role="dialog"
        data-sparetime-program-window
        data-window-resized={String(Boolean(movement.box))}
        data-window-program={title}
        aria-keyshortcuts="Alt+Shift+ArrowLeft Alt+Shift+ArrowRight Alt+Shift+ArrowUp Alt+Shift+ArrowDown"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        data-reduce-motion={String(reduceMotion)}
        style={{ ...movement.style, "--st-window-width": desktopWidth }}
        className={`relative flex h-full max-h-full min-w-0 w-full flex-col border border-[var(--st-ink)] bg-[var(--st-surface)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[var(--st-ink)] sm:max-h-[min(88dvh,46rem,100%)] sm:w-[min(var(--st-window-width),92vw)] ${
          flush ? "sm:h-[min(88dvh,46rem)]" : "sm:h-auto"
        }`}
      >
        <div ref={titleBarRef} {...movement.handlers} data-window-titlebar
          className="relative flex shrink-0 items-center justify-between gap-2 border-b border-[var(--st-ink)] px-2 py-1">
          <h2 id={titleId} className="min-w-0 truncate px-1 font-display text-base tracking-wide">
            {title}
          </h2>
          {/* Rain from the mark. Decorative; pointer-events-none keeps dragging on the title bar. */}
          <span aria-hidden="true" className="st-rain pointer-events-none h-[6px] min-w-0 flex-1" />
          <div className="flex shrink-0 items-center gap-1">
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
              style={{ maxHeight: placement.maxHeight, ...(placement.upward ? { bottom: "calc(100% + 2px)" } : { top: "calc(100% + 2px)" }) }}
              className="absolute right-1 z-20 w-60 max-w-[calc(100%_-_0.5rem)] overflow-y-auto overscroll-contain border border-[var(--st-ink)] bg-[var(--st-surface)]"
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
                        className="st-hand block w-full px-2 py-2 text-left text-sm hover:bg-[var(--st-paper-deep)]"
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

        <div
          ref={bodyRef}
          className={
            flush
              ? "st-window-body st-draw relative min-h-0 flex-1 overflow-hidden"
              : "st-window-body st-draw min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6"
          }
        >
          {children}
        </div>
        {!keyboardBox && <WindowResizeHandles handlers={movement.resizeHandlers} />}
      </div>
    </div>
  );
}