/** A drawn piece (pixel-buffer.js) as a CSS picture. Browser only. */
export function sheetOf(piece) {
  const sheet = Object.assign(document.createElement("canvas"), { width: piece.width, height: piece.height });
  const context = sheet.getContext("2d");
  if (!context) return "none";
  const image = context.createImageData(piece.width, piece.height);
  piece.pixels.forEach((gray, i) => image.data.set([gray, gray, gray, 255], i * 4));
  context.putImageData(image, 0, 0);
  return `url(${sheet.toDataURL()})`;
}
