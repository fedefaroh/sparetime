import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const CHROME_BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-transparent px-2.5 text-[11px] tracking-wide hover:border-[var(--st-ink)] hover:bg-[var(--st-paper-deep)] active:translate-y-px sm:min-h-[2.25rem]";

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
  children,
}) {
  const { reduceMotion } = useSparetime();
  // On-screen keyboard: shrink the window to the visible viewport so the title
  // bar (and Close) and the typing field stay on screen.
  const [keyboardBox, setKeyboardBox] = useState(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () =>
      setKeyboardBox(
        viewport.height < window.innerHeight - 80
          ? { height: viewport.height, top: viewport.offsetTop }
          : null,
      );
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
  const panelRef = useRef(null);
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

  // Move focus into the window so the dialog is announced and Tab starts here.
  useEffect(() => {
    shellRef.current?.focus({ preventScroll: true });
  }, []);

  const closePanel = useCallback(() => {
    const current = panel;
    if (!current) return;
    setPanel(null);
    (current === "menu" ? menuTriggerRef : settingsTriggerRef).current?.focus();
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
    panelRef.current?.querySelector(FOCUSABLE)?.focus();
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
    if (event.key === "Escape") {
      event.preventDefault();
      // The first Escape closes an open panel and returns to its trigger.
      if (panel) closePanel();
      else onClose();
      return;
    }
    if (event.key !== "Tab") return;

    const nodes = shellRef.current?.querySelectorAll(FOCUSABLE);
    if (!nodes || nodes.length === 0) return;
    const list = Array.from(nodes);
    const first = list[0];
    const last = list[list.length - 1];

    if (!shellRef.current.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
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
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        data-reduce-motion={String(reduceMotion)}
        className={`st-fade-in flex h-full w-full flex-col border border-[var(--st-ink)] bg-[var(--st-surface)] outline-none sm:max-h-[min(88dvh,46rem)] sm:w-[min(46rem,92vw)] ${
          flush ? "sm:h-[min(88dvh,46rem)]" : "sm:h-auto"
        }`}
      >
        <div className="relative flex items-center justify-between gap-2 border-b border-[var(--st-ink)] px-2 py-1">
          <h2 id={titleId} className="truncate px-1 font-display text-[12px] tracking-wide">
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-1">
            {menuItems.length > 0 ? (
              <button
                ref={menuTriggerRef}
                type="button"
                aria-haspopup="true"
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
                aria-haspopup="true"
                aria-expanded={panel === "settings"}
                onClick={() => togglePanel("settings")}
                className={CHROME_BUTTON}
              >
                Settings
              </button>
            ) : null}
            <button type="button" onClick={onClose} className={CHROME_BUTTON}>
              Close
            </button>
          </div>

          {panel ? (
            <div
              ref={panelRef}
              className="absolute right-1 top-[calc(100%+2px)] z-20 w-60 border border-[var(--st-ink)] bg-[var(--st-surface)]"
            >
              {panel === "menu" ? (
                <ul className="p-1">
                  {menuItems.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => {
                          setPanel(null);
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
              ? "relative min-h-0 flex-1 overflow-hidden"
              : "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6"
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}