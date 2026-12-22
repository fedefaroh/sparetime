// Camera image processing. Everything runs on this device: the live frame and
// the captured photo are the same ordered-dither black-and-white pixels, and the
// saved PNG is that capture scaled up with nearest-neighbor. Colors here are
// fixed values, never theme tokens, so Light or Dark cannot change a photo or
// an export.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const EXPORT_SCALE = 3;

// Portrait cameras get a portrait frame, landscape cameras a landscape one.
export function frameSize(videoWidth, videoHeight) {
  return videoHeight > videoWidth ? { width: 240, height: 320 } : { width: 320, height: 240 };
}

// The ordered Bayer dither with the existing contrast, in place on RGBA data.
export function ditherImageData(data, width, height) {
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
  return data;
}

// Draws the video (cover-cropped, mirrored for selfie views) onto `canvas` and
// dithers it in place. Returns false until the video has a frame. The preview
// and every capture come from this one canvas, so mirroring always matches.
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
  ditherImageData(image.data, width, height);
  ctx.putImageData(image, 0, 0);
  return true;
}

export function snapshotCanvas(source, doc = document) {
  const copy = doc.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext("2d").drawImage(source, 0, 0);
  return copy;
}

function stamp(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function photoFilename(kind = "photo", date = new Date()) {
  return kind === "strip" ? `Sparetime photo strip ${stamp(date)}.png` : `Sparetime photo ${stamp(date)}.png`;
}

export function exportSize(width, height) {
  return { width: width * EXPORT_SCALE, height: height * EXPORT_SCALE };
}

// Starts a PNG download of the photo at 3x, nearest-neighbor. Resolves
// { ok: true } once the browser was asked to download (not proof it was
// saved), or { ok: false, reason: "encode" | "download" }. The photo itself is
// never touched, so it stays on screen after a failure.
export function savePhotoPng(photo, filename, { doc = document, urls = URL, schedule = setTimeout } = {}) {
  return new Promise((resolve) => {
    let out;
    try {
      const size = exportSize(photo.width, photo.height);
      out = doc.createElement("canvas");
      out.width = size.width;
      out.height = size.height;
      const ctx = out.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(photo, 0, 0, size.width, size.height);
    } catch {
      resolve({ ok: false, reason: "encode" });
      return;
    }

    const onBlob = (blob) => {
      if (!blob) {
        resolve({ ok: false, reason: "encode" });
        return;
      }
      let url = null;
      try {
        url = urls.createObjectURL(blob);
        const link = doc.createElement("a");
        link.href = url;
        link.download = filename ?? photoFilename();
        doc.body.appendChild(link);
        link.click();
        link.remove();
      } catch {
        if (url) urls.revokeObjectURL(url);
        resolve({ ok: false, reason: "download" });
        return;
      }
      schedule(() => urls.revokeObjectURL(url), 2000);
      resolve({ ok: true });
    };

    try {
      out.toBlob(onBlob, "image/png");
    } catch {
      resolve({ ok: false, reason: "encode" });
    }
  });
}

export function exportMessage(result, noun = "photo") {
  if (result.ok) return "Download started. Check your browser's downloads to keep it.";
  if (result.reason === "download") return `The download could not start. Your ${noun} is still here, so you can try again.`;
  return `The PNG could not be made. Your ${noun} is still here, so you can try again.`;
}