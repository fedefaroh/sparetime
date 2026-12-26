// The three helpers beside the machine: splitting a bill, converting, and the days between two
// dates. Everything is worked out here, on the device. No React.
import { readDay } from "./calendar-days.js";
import { formatNumber } from "./calculator-engine.js";

/** What someone typed, as a number, or null. Commas may be there for thousands. */
export function readNumber(text) {
  const plain = String(text).replace(/[\s,]/g, "").replace("−", "-");
  return /^-?(\d+\.?\d*|\.\d+)$/.test(plain) && Number.isFinite(Number(plain)) ? Number(plain) : null;
}

const cents = (amount) => Math.round((amount + Number.EPSILON * amount) * 100);
export const money = (amount) => amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Everyone pays the same, rounded up to a whole cent; `over` is what that leaves spare. */
export function splitBill(amount, tip, people) {
  const bill = cents(amount);
  const extra = Math.round((bill * tip) / 100);
  const each = Math.ceil((bill + extra) / people);
  return { tip: extra / 100, total: (bill + extra) / 100, each: each / 100, over: each * people - bill - extra };
}

// Each unit as so many of the first one in its row. Cups and spoons are the American ones.
const CUP = 236.5882365;
export const UNITS = {
  cooking: { name: "Cooking", start: ["cup", "ml"], units: { ml: ["milliliters", 1], l: ["liters", 1000], tsp: ["teaspoons", CUP / 48], tbsp: ["tablespoons", CUP / 16], floz: ["fluid ounces", CUP / 8], cup: ["cups", CUP] } },
  weight: { name: "Weight", start: ["lb", "kg"], units: { g: ["grams", 1], kg: ["kilograms", 1000], oz: ["ounces", 28.349523125], lb: ["pounds", 453.59237] } },
  distance: { name: "Distance", start: ["mi", "km"], units: { cm: ["centimeters", 0.01], m: ["meters", 1], km: ["kilometers", 1000], in: ["inches", 0.0254], ft: ["feet", 0.3048], mi: ["miles", 1609.344] } },
  heat: { name: "Temperature", start: ["f", "c"], units: { f: ["°F"], c: ["°C"] } },
};

export function convert(kind, value, from, to) {
  if (kind === "heat") return from === to ? value : from === "f" ? ((value - 32) * 5) / 9 : (value * 9) / 5 + 32;
  const { units } = UNITS[kind];
  return (value * units[from][1]) / units[to][1];
}
/** Close enough to use: two places, or more for something very small. */
export function roughly(n) {
  const abs = Math.abs(n);
  return Number(abs !== 0 && abs < 1 ? n.toPrecision(3) : n.toFixed(abs >= 1000 ? 1 : 2));
}
/** "2 cups" → what it is called for that many. */
export const unitName = (kind, unit, value) => {
  const [name] = UNITS[kind].units[unit];
  if (value !== 1 || kind === "heat") return name;
  return name === "feet" ? "foot" : name === "inches" ? "inch" : name === "fluid ounces" ? "fluid ounce" : name.slice(0, -1);
};

const dayNumber = ({ year, month, day }) => {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  return Math.round(date.getTime() / 86_400_000);
};
/** Whole days from one "2026-12-26" to another, or null if either isn't a day. */
export function daysBetween(from, to) {
  const [a, b] = [readDay(from), readDay(to)];
  return a && b ? dayNumber(b) - dayNumber(a) : null;
}
const some = (number, one) => `${formatNumber(number)} ${one}${number === 1 ? "" : "s"}`;
export const daysText = (days) => some(Math.abs(days), "day");
/** The same length in weeks, once there is a week of it. */
export function weeksText(days) {
  const length = Math.abs(days);
  if (length < 7) return "";
  return [some(Math.floor(length / 7), "week"), length % 7 && some(length % 7, "day")].filter(Boolean).join(" and ");
}
