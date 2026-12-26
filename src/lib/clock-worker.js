// Waits, then says so. A page nobody is looking at has its own waiting slowed down; this isn't.
let waiting;
globalThis.onmessage = ({ data }) => {
  clearTimeout(waiting);
  if (data !== null) waiting = setTimeout(() => globalThis.postMessage(0), data);
};
