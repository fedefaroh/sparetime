import { useCallback, useRef, useState } from "react";
import { exportMessage, photoFilename, savePhotoPng } from "@/lib/camera-image";

/**
 * One PNG download at a time: presses while a download is being prepared are
 * ignored. The message says a download started, never that a file was saved.
 */
export function usePhotoExport() {
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const save = useCallback(async (canvas, kind = "photo", noun = "photo") => {
    if (busy.current || !canvas) return;
    busy.current = true;
    setSaving(true);
    setMessage("");
    const result = await savePhotoPng(canvas, photoFilename(kind));
    busy.current = false;
    setSaving(false);
    setMessage(exportMessage(result, noun));
  }, []);

  const reset = useCallback(() => setMessage(""), []);

  return { saving, message, save, reset };
}