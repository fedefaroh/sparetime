import { dollars } from "@/lib/exchange-account";

/** What's written on an order slip before it's handed in. The prices are null when that line isn't used. */
export const BLANK = { of: null, put: null, at: null, stop: null, target: null };
export const number = (text) => { const value = Number(String(text ?? "").replace(/[,$\s]/g, "")); return String(text ?? "").trim() && Number.isFinite(value) ? value : NaN; };

const UNITS = { gold: "ounces", silver: "ounces", oil: "barrels", coffee: "pounds", "eur-usd": "euros", "gbp-usd": "pounds", "usd-jpy": "dollars", "aud-usd": "Australian dollars", nightcoin: "coins", ember: "coins" };
/** "1.68 ounces", "42 shares". */
export const sizeSaid = ({ id }, size) => `${size.toLocaleString("en-US", { maximumFractionDigits: size >= 1000 ? 0 : size >= 10 ? 2 : 4 })} ${UNITS[id] ?? (id.endsWith("-index") ? "units" : "shares")}`;
export const momentSaid = (t) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const paidSaid = (trade, instrument, priced) => `${trade.side === "buy" ? "Bought" : "Sold"} ${dollars(trade.put)} at ${priced(instrument, trade.start.p)}`;
