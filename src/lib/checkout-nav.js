/**
 * Opens hosted Checkout as a top-level page. Inside the builder's iframe a new tab is
 * opened synchronously in the click handler (before any await) so popup blockers allow it.
 */
export function beginCheckoutWindow() {
  const framed = window.self !== window.top;
  const tab = framed ? window.open("", "_blank") : null;
  if (framed && !tab) throw new Error("Allow popups to continue to checkout.");
  if (tab) tab.opener = null;
  return {
    go: (url) => (tab ? tab.location.replace(url) : window.location.assign(url)),
    abort: () => tab?.close(),
  };
}