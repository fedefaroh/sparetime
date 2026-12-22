// Fits the viewfinder (or a captured photo) into the space the Workspace
// actually gives the program, keeping the processed image's aspect ratio. On
// very short screens it keeps a usable minimum and lets the program scroll.

export const MIN_FRAME = 160;
export const BOOTH_SIDE_MIN = 640; // Photo Booth puts the strip preview beside the viewfinder from here

export function fitFrame(space, ratio, min = MIN_FRAME) {
  if (!space || !ratio || !(space.width > 0)) return null;
  const width = Math.max(0, space.width);
  const height = Math.max(0, space.height);
  let fit = Math.min(width, height * ratio);
  if (fit < min) fit = Math.min(width, min);
  const w = Math.floor(fit);
  return { width: w, height: Math.floor(w / ratio) };
}