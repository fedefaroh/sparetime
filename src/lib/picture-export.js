// Saving a picture Sparetime drew itself (Night Drive's photographs) as a PNG.
// Everything runs on this device, and nothing here touches a camera.

export const EXPORT_SCALE = 3;

export function exportSize(width, height) {
  return { width: width * EXPORT_SCALE, height: height * EXPORT_SCALE };
}

// Starts a PNG download of a drawn picture at 3x, nearest-neighbor. Resolves
// { ok: true } once the browser was asked to download (not proof it was
// saved), or { ok: false, reason: "encode" | "download" }. The picture itself is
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
        link.download = filename;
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
