import { useState } from "react";
import { LOOKS, TOOLS } from "@/lib/exchange-chart";
import { FRAMES } from "@/lib/exchange-prices";
import { STUDIES } from "@/lib/exchange-studies";

// Each picture on a key is drawn in squares, on a grid of eleven.
const MARK = {
  candles: "M2 3h1V1h1v2h1v5H4v2H3V8H2zM7 4h1V2h1v2h1v4H9v1H8V8H7zM8 5v2h1V5z",
  bars: "M3 1h1v9H3zM1 7h2v1H1zM4 3h2v1H4zM8 2h1v7H8zM6 4h2v1H6zM9 7h2v1H9z",
  line: "M0 8h2v1H0zM2 6h1v2H2zM3 5h1v1H3zM4 6h1v1H4zM5 7h1v1H5zM6 5h1v2H6zM7 3h1v2H7zM8 2h3v1H8z",
  area: "M0 7h2v4H0zM2 5h2v6H2zM4 6h2v5H4zM6 4h2v7H6zM8 2h3v9H8z",
  level: "M0 5h11v1H0zM4 3h3v1H4zM4 7h3v1H4zM4 4h1v3H4zM6 4h1v3H6z",
  trend: "M0 8h3v3H0zM3 7h1v1H3zM4 6h1v1H4zM5 5h1v1H5zM6 4h1v1H6zM7 3h1v1H7zM8 0h3v3H8z",
  box: "M1 2h9v7H1zM2 3v5h7V3z",
  fib: "M0 0h11v1H0zM0 3h11v1H0zM0 6h11v1H0zM0 10h11v1H0z",
  measure: "M0 3h11v5H0zM1 4v3h9V4H9v2H8V4H6v1H5V4H3v2H2V4z",
  rub: "M5 1h3v1h1v1h1v3H9v1H8v1H7v1H6v1H3V9H2V8H1V5h1V4h1V3h1V2h1zM3 5v2h1v1h2V7H5V6H4V5z",
};
const Mark = ({ id }) => <svg viewBox="0 0 11 11" width="22" height="22" aria-hidden="true" shapeRendering="crispEdges" className="st-bench-mark"><path fillRule="evenodd" d={MARK[id]} /></svg>;
const Key = ({ on, says, onClick, disabled, children }) => <button type="button" aria-pressed={on} aria-label={says} title={says} disabled={disabled} onClick={onClick} className="st-hand st-button">{children}</button>;

/** The keys on the bench. Where they don't all fit, the lower ones take turns. */
export default function Keys({ bench, place, floor, tool, canRub, onFloor, onTool, onRub, onDeal }) {
  const [set, setSet] = useState("deal");
  const { mode } = bench, small = mode === "tabs" || mode === "one";
  const frames = small ? FRAMES.filter(({ id }) => id !== "30m" || floor.frame === "30m") : FRAMES;
  const times = <div role="group" aria-label="How long each bar is" className="st-bench-keys" data-fill={small || undefined}>{frames.map(({ id, name, says }) => <Key key={id} on={floor.frame === id} says={says} onClick={() => onFloor({ frame: id })}>{name}</Key>)}</div>;
  const looks = <div role="group" aria-label="How the price is drawn" className="st-bench-keys" data-fill={small || undefined}>{LOOKS.map(([id, name]) => <Key key={id} on={floor.look === id} says={name} onClick={() => onFloor({ look: id })}>{small ? <><Mark id={id} /><span>{name}</span></> : <Mark id={id} />}</Key>)}</div>;
  const reckoned = <div role="group" aria-label="Worked out from the price" className="st-bench-keys" data-fill={small || undefined}>{STUDIES.map(({ id, name, short, says }) => { const on = floor.studies.includes(id); return <Key key={id} on={on} says={`${name}. ${says}`} onClick={() => onFloor(({ studies }) => ({ studies: studies.includes(id) ? studies.filter((one) => one !== id) : [...studies, id] }))}>{small ? short : name}</Key>; })}</div>;
  const tools = <div role="group" aria-label="Draw on the chart" className="st-bench-keys" data-fill={small || undefined}>{TOOLS.map(({ id, says }) => <Key key={id} on={tool === id} says={says} onClick={() => onTool(tool === id ? null : id)}><Mark id={id} /></Key>)}<Key says="Rub out the chosen drawing, or the last one" disabled={!canRub} onClick={onRub}><Mark id="rub" /></Key></div>;
  const deal = <div role="group" aria-label="Trade" className="st-bench-keys" data-fill="true" data-deal="true"><Key onClick={() => onDeal("sell")}>Sell</Key><Key onClick={() => onDeal("buy")}>Buy</Key></div>;
  const all = { deal, times, looks, studies: reckoned, tools };
  const names = [...(small ? [["deal", "Trade"]] : []), ...(mode === "one" ? [["times", "Time"]] : []), ...(small ? [["looks", "Look"]] : []), ["studies", "Studies"], ["tools", "Draw"]];
  const at = names.some(([id]) => id === set) ? set : names[0][0], turn = names[(names.findIndex(([id]) => id === at) + 1) % names.length];
  return (
    <>
      {bench.times ? <div className="st-bench-row" style={place(bench.times)}>{times}{small ? null : looks}</div> : null}
      <div className="st-bench-row" data-rows={mode === "tabs" || undefined} style={place(bench.keys)}>
        {mode === "all" ? <>{reckoned}{tools}</> : null}
        {mode === "tabs" ? <div role="group" aria-label="Which keys" className="st-bench-tabs">{names.map(([id, name]) => <button key={id} type="button" aria-pressed={at === id} onClick={() => setSet(id)} className="st-hand">{name}</button>)}</div> : null}
        {mode === "swap" || mode === "one" ? <button type="button" onClick={() => setSet(turn[0])} aria-label={`Show the keys for ${turn[1].toLowerCase()}`} className="st-hand st-button st-bench-turn">{turn[1]} ›</button> : null}
        {mode === "all" ? null : all[at]}
      </div>
    </>
  );
}
