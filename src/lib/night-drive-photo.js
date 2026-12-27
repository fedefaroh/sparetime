// A photograph in Just Drive: the same moment, drawn larger and without the numbers, saved as a picture.
import { drawDrive } from "./night-drive-draw";
import { Light } from "./night-drive-light";

const [TALL, TIMES_LARGER] = [360, 3];

/** `width` is how many times wider than tall. Resolves once the file is on its way; throws if it can't be made. */
export async function savePicture({ drive, camera, view, others, radio, width, name }) {
  const picture = new Light(Math.round(TALL * Math.min(2.4, Math.max(0.5, width))), TALL);
  drawDrive(picture, drive, camera, { view, others, radio, shown: "nothing" });
  const small = document.createElement("canvas");
  [small.width, small.height] = [picture.width, picture.height];
  picture.show(small.getContext("2d"));
  const large = document.createElement("canvas");
  [large.width, large.height] = [small.width * TIMES_LARGER, small.height * TIMES_LARGER];
  const context = large.getContext("2d");
  context.imageSmoothingEnabled = false;
  context.drawImage(small, 0, 0, large.width, large.height);
  const blob = await new Promise((resolve, reject) => {
    large.toBlob((made) => (made ? resolve(made) : reject(new Error("No picture"))), "image/png");
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
