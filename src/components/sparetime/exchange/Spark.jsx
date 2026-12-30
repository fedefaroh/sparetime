import { useMemo } from "react";
import { barsOf } from "@/lib/exchange-prices";

const [W, H] = [64, 18];

/** The last stretch of a price, as a line small enough to sit in a row. */
export function Spark({ values }) {
  if (values.length < 2) return null;
  const [low, high] = [Math.min(...values), Math.max(...values)], y = (value) => (high === low ? H / 2 : H - 2 - ((value - low) / (high - low)) * (H - 4));
  return <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="st-quote-spark"><polyline points={values.map((value, i) => `${((i / (values.length - 1)) * W).toFixed(1)},${y(value).toFixed(1)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>;
}
/** About the last eight hours it was open. */
export function LiveSpark({ id, now }) {
  const minute = Math.floor(now / 60000), values = useMemo(() => barsOf(id, "15m", minute * 60000, 32).slice(-32).map(({ c }) => c), [id, minute]);
  return <Spark values={values} />;
}
