// Keeps the trading account on this device, and takes it through whatever the prices have done since. No React but the hook that reads it.
import { useSyncExternalStore } from "react";
import { cleanAccount, close, move, openAccount, place, settle } from "./exchange-account.js";

export const ACCOUNT_KEY = "sparetime.exchange.account";
const INITIAL = { ready: false, account: null, saved: true };
let state = INITIAL;
const listeners = new Set();
const set = (next) => { state = next; listeners.forEach((listener) => listener()); };
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
export const useAccount = () => useSyncExternalStore(subscribe, () => state, () => INITIAL);

const read = (raw) => { try { return cleanAccount(JSON.parse(raw)); } catch { return null; } };
let bound = false;
export function loadAccount() {
  if (state.ready) return;
  let raw = null;
  try { raw = window.localStorage.getItem(ACCOUNT_KEY); } catch { /* It works for this visit; nothing is kept. */ }
  set({ ready: true, account: read(raw), saved: true });
  if (bound) return;
  bound = true;
  window.addEventListener("storage", (event) => { if (state.ready && (event.key === ACCOUNT_KEY || event.key === null)) set({ ready: true, account: read(event.newValue), saved: true }); });
}
export function forgetAccount() { set(INITIAL); if (bound) loadAccount(); }
function keep(account) {
  let saved = true;
  try { if (account) window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)); else window.localStorage.removeItem(ACCOUNT_KEY); } catch { saved = false; }
  set({ ready: true, account, saved });
}
const act = (result) => { if (result.account) keep(result.account); return result; };

export const beginAccount = (began, now) => keep(openAccount(began, now));
export const endAccount = () => keep(null);
/** Brings the account up to `now`, and saves it when something in it has happened. */
export function catchUp(now) {
  if (!state.account) return;
  const next = settle(state.account, now);
  if (next !== state.account) keep(next);
  else if (now > next.settled) state = { ...state, account: { ...next, settled: now } }; // nothing to show or save, but these minutes needn't be looked at again
}
export const placeOrder = (order, now) => act(place(state.account, order, now, Math.random().toString(36).slice(2, 10)));
export const moveTrade = (id, change, now) => act(move(state.account, id, change, now));
export const closeTrade = (id, now) => act(close(state.account, id, now));
export const lookedAt = (now) => { if (state.account) keep({ ...state.account, looked: now }); };
