import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useWholeScreen } from "@/components/sparetime/room/WholeScreen";
import { useLettering } from "@/hooks/useLettering";
import { useSize } from "@/hooks/use-size";
import { drawDashboard, planDashboard, scaleFor } from "@/lib/night-drive-dashboard";
import { Light } from "@/lib/night-drive-light";

const DASH = 180_000; // about how many pixels the whole screen would have at the dashboard's size

/** The dashboard's picture, with the key you're holding down in it. */
function DashPicture({ plan, on, down }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const picture = new Light(plan.w, plan.h);
    drawDashboard(picture, { ...plan, on: new Set(on ? on.split(" ") : []), down });
    picture.show(ref.current.getContext("2d"));
  }, [plan, on, down]);
  return <canvas ref={ref} width={plan.w} height={plan.h} aria-hidden="true" style={{ width: plan.w * plan.u, height: plan.h * plan.u }} />;
}

/**
 * The car's own screen: what's outside fills it, and along the bottom is the dashboard, which is what there is to press and to read.
 * `rows` are rows of keys, or `rows(W, H)` gives them for a screen this size: each { id, label, words, share, on, onClick, mainRef, more }, where `words` is a shorter name for the key and `on` lights its
 * lamp. `line` is what its window says, and `side` what's at the other end of it. `body` is for more than a line: the window grows to hold it.
 * `dialog` names what has stopped the drive, if something has. `children({ width, height, dots })` is what's outside, in CSS pixels.
 */
export default function Wheel({ heading, rows: rowsFor, line = null, side = null, body = null, edge = true, dialog = null, keyProps = {}, onEscape, onKeyDown, children, ...rest }) {
  useWholeScreen();
  const { reduceMotion } = useSparetime();
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const insideRef = useRef(null);
  const [tall, setTall] = useState(0); // how tall what's in the window is
  const [down, setDown] = useState(null);
  const lettering = useLettering();
  const size = useSize(stageRef);
  const [W, H] = size ? [Math.round(size.width), Math.round(size.height)] : [0, 0];
  const dots = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const rows = typeof rowsFor === "function" ? rowsFor(W, H) : rowsFor;
  const has = Boolean(body);
  const shape = JSON.stringify(rows.map((row) => row.map(({ id, share = 1 }) => [id, share])));
  const plan = useMemo(() => {
    if (!W || !H) return null;
    return planDashboard(W, H, { u: Math.max(1.5, Math.min(3, scaleFor(W, H, DASH, 2))), rows: JSON.parse(shape), edge, body: has ? Math.max(60, tall) : 0 });
  }, [W, H, shape, edge, has, tall]);

  useLayoutEffect(() => {
    const inside = insideRef.current;
    if (!has || !inside) return undefined;
    const measure = () => setTall(Math.ceil(inside.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inside);
    return () => observer.disconnect();
  }, [has, lettering, Boolean(plan)]);

  // Opening it moves focus to its name, unless something in it has it. If what had the focus goes, the name takes it.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage.contains(document.activeElement)) titleRef.current.focus({ preventScroll: true });
    const observer = new MutationObserver(() => {
      if (stage.isConnected && document.activeElement === document.body) titleRef.current?.focus({ preventScroll: true });
    });
    observer.observe(stage, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const place = ({ x, y, w, h }) => ({ left: x * plan.u, top: y * plan.u, width: w * plan.u, height: h * plan.u });
  const keys = rows.flat();
  const on = keys.filter((key) => key.on).map(({ id }) => id).join(" ");
  const dash = plan ? plan.h * plan.u : 0;
  return (
    <div
      data-sparetime-program-window
      data-window-program="Night Drive"
      data-reduce-motion={String(reduceMotion)}
      className="st-wheel"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing || !onEscape) return;
        event.preventDefault();
        onEscape();
      }}
      {...rest}
    >
      <div ref={stageRef} className="st-wheel-stage" data-wide={plan?.wide ? "true" : undefined}>
        <h1 ref={titleRef} tabIndex={-1} className="sr-only">{heading}</h1>
        {plan ? (
          <>
            <div className="st-wheel-out" style={{ height: Math.max(0, H - dash) }}>{children({ width: W, height: Math.max(1, H - dash), stage: [W, H], dots })}</div>
            <div
              className="st-wheel-dash"
              style={{ height: dash }}
              role={dialog ? "alertdialog" : undefined}
              aria-label={dialog ?? undefined}
              {...(dialog ? keyProps : {})}
              onPointerDown={(event) => setDown(event.target.closest?.("[data-key]")?.dataset.key ?? null)}
              onPointerUp={() => setDown(null)}
              onPointerCancel={() => setDown(null)}
              onPointerLeave={() => setDown(null)}
            >
              <DashPicture plan={plan} on={on} down={down} />
              {body ? (
                <div className="st-wheel-body" style={place(plan.well)}><div ref={insideRef}>{body}</div></div>
              ) : (
                <div className="st-wheel-line" style={place(plan.well)}><p role="status"><span>{line}</span></p>{side ? <p className="st-wheel-side">{side}</p> : null}</div>
              )}
              {keys.map(({ id, label, words, on: lit, mainRef, onClick, more }, i) => (
                <button key={id} ref={mainRef} type="button" data-key={id} aria-label={words && words !== label ? label : undefined} onClick={onClick} className="st-hand st-wheel-key" data-lit={lit ? "true" : undefined} style={place(plan.keys[i])} {...more}>{words ?? label}</button>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
