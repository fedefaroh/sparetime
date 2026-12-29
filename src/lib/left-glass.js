// The misted window as it was left, handed from the entrance to home, so coming in carries on from the very same picture.
let left = null;

/** Keeps a copy of the window's canvas and where it stood. */
export function keepGlass(canvas) {
  left = null;
  const box = canvas?.parentElement;
  if (!canvas?.width || !box) return;
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext("2d")?.drawImage(canvas, 0, 0);
  copy.style.width = canvas.style.width;
  copy.style.height = canvas.style.height;
  left = { canvas: copy, width: box.clientWidth, height: box.clientHeight };
}
export const leftGlass = () => left;
export const forgetGlass = () => {
  left = null;
};
