// The entrance as it was left, handed to home so coming in carries on from the very same picture: the computer, the
// window behind it, and what stands on its lip. And home as it was left, for stepping back out.
let left = null;
let home = null;

/** The same picture again, for looking at only. */
function copyOf(element) {
  const copy = element.cloneNode(true);
  const from = element.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => canvas.width && canvas.getContext("2d")?.drawImage(from[i], 0, 0));
  copy.inert = true;
  return copy;
}

/** Keeps a copy of the page `element`, laid out by `plan` (entrance-machine.js), and of the window with its mist and without. */
export function keepEntrance(element, plan, glass) {
  left = null;
  if (!element || !plan || !glass) return;
  const copy = copyOf(element);
  copy.dataset.leaving = "true"; // the key stays down, and the lamp beside it on
  copy.querySelector(".st-entrance-lamp")?.setAttribute("data-lit", "true");
  const misted = new Uint32Array(glass.width * glass.height);
  glass.paint(misted);
  left = { element: copy, plan, glass: { width: glass.width, height: glass.height, misted, clear: Uint32Array.from(glass.live, (gray) => (255 << 24) | (gray << 16) | (gray << 8) | gray) } };
}
export const leftEntrance = () => left;
export const forgetEntrance = () => {
  left = null;
};

/** Keeps home as it is now: its room, how that's laid out (home-room.js), and where its corner is on the screen. */
export function keepHome(room, { plan, stand }) {
  const stage = room.parentElement;
  home = stage && { element: copyOf(room), plan, stand, left: room.offsetLeft, top: room.offsetTop - stage.scrollTop, w: stage.clientWidth, h: stage.clientHeight };
}
/** Home, for someone stepping back out of it. Once. */
export function leftHome() {
  const was = home;
  home = null;
  return was;
}
