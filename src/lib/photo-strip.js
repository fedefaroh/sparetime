// Photo Booth strip: four equal frames stacked in exposure order on white, with
// thin black frame outlines and a thin black outer border. Built from the same
// dithered captures the Camera makes; no interface drawing is ever included.
// Colors are fixed, so Light or Dark never changes the strip.
export const STRIP_MARGIN = 16;
export const STRIP_GAP = 10;

export function stripSize(frameWidth, frameHeight, count) {
  return {
    width: frameWidth + STRIP_MARGIN * 2,
    height: frameHeight * count + STRIP_GAP * (count - 1) + STRIP_MARGIN * 2,
  };
}

export function composeStrip(frames, doc = document) {
  if (!frames.length) throw new Error("No frames to compose.");
  const fw = frames[0].width;
  const fh = frames[0].height;
  if (frames.some((frame) => frame.width !== fw || frame.height !== fh)) {
    throw new Error("Strip frames differ in size.");
  }
  const { width, height } = stripSize(fw, fh, frames.length);

  const canvas = doc.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1;
  frames.forEach((frame, index) => {
    const y = STRIP_MARGIN + index * (fh + STRIP_GAP);
    ctx.drawImage(frame, STRIP_MARGIN, y, fw, fh);
    ctx.strokeRect(STRIP_MARGIN - 0.5, y - 0.5, fw + 1, fh + 1);
  });

  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);
  return canvas;
}