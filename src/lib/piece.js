// A drawn piece with clear places and its own shadow, on a canvas or as a CSS picture. Browser only.
import { CLEAR, SHADOW } from "./journal-art.js";

export function paintPiece(canvas, piece) {
  canvas.width = piece.width;
  canvas.height = piece.height;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  const image = context.createImageData(piece.width, piece.height);
  piece.pixels.forEach((gray, i) => image.data.set(gray === CLEAR ? [0, 0, 0, 0] : gray === SHADOW ? [0, 0, 0, 92] : [gray, gray, gray, 255], i * 4));
  context.putImageData(image, 0, 0);
  return canvas;
}
export const pieceUrl = (piece) => `url(${paintPiece(document.createElement("canvas"), piece).toDataURL()})`;
