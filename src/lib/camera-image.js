// Camera image processing. Everything runs on this device: the live frame and
// the captured photo are the same ordered-dither black-and-white pixels, and the
// saved PNG is that capture scaled up with nearest-neighbor.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const EXPORT_SCALE = 3;

// Portrait cameras get a portrait frame, landscape cameras a landscape one.
function frameSize(videoWidth, videoHeight) {
  return videoHeight > videoWidth ? { width: 240, height: 320 } : { width: 320, height: 240 };
}

// Draws the video (cover-cropped, mirrored for selfie views) onto `canvas` and
// dithers it in place. Returns false until the video has a frame.
export function drawDitheredFrame(video, canvas, ctx, mirrored) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return false;

  const { width, height } = frameSize(vw, vh);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const scale = Math.max(width / vw, height / vh);
  const sw = width / scale;
  const sh = height / scale;
  ctx.save();
  if (mirrored) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, width, height);
  ctx.restore();

  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      let luma = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      luma = Math.min(1, Math.max(0, (luma - 0.5) * 1.25 + 0.5));
      const threshold = (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
      const value = luma > 0.5 + (threshold - 0.5) * 0.7 ? 255 : 0;
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return true;
}

export function snapshotCanvas(source) {
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext("2d").drawImage(source, 0, 0);
  return copy;
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// Resolves true once the PNG download has been started.
export function savePhotoPng(photo, filename) {
  return new Promise((resolve) => {
    const out = document.createElement("canvas");
    out.width = photo.width * EXPORT_SCALE;
    out.height = photo.height * EXPORT_SCALE;
    const ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(photo, 0, 0, out.width, out.height);
    out.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename ?? `Sparetime photo ${stamp()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      resolve(true);
    }, "image/png");
  });
}