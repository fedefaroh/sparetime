// Photo Booth strip: four equal frames stacked in exposure order on white, with
// thin black frame outlines and a thin black outer border. Built from the same
// dithered captures the Camera makes; no interface drawing is ever included.
const MARGIN = 16;
const GAP = 10;

export function composeStrip(frames) {
  const fw = frames[0].width;
  const fh = frames[0].height;
  const width = fw + MARGIN * 2;
  const height = fh * frames.length + GAP * (frames.length - 1) + MARGIN * 2;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1;
  frames.forEach((frame, index) => {
    const y = MARGIN + index * (fh + GAP);
    ctx.drawImage(frame, MARGIN, y, fw, fh);
    ctx.strokeRect(MARGIN - 0.5, y - 0.5, fw + 1, fh + 1);
  });

  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);
  return canvas;
}