import { useEffect, useState } from "react";
import { TILE, drawTile } from "@/lib/bulletin-art";
import { readPalette } from "@/lib/mothlight-draw";

const made = new Map(); // each tile is drawn once
function tileUrl(id) {
  if (!made.has(id)) {
    const canvas = document.createElement("canvas");
    canvas.width = TILE;
    canvas.height = TILE;
    drawTile(canvas.getContext("2d"), readPalette(), id);
    made.set(id, `url(${canvas.toDataURL()})`);
  }
  return made.get(id);
}

/** Something papered with one of the wallpapers; plain for "none". */
export default function Wallpaper({ id, className = "", children }) {
  const [image, setImage] = useState(undefined);
  useEffect(() => {
    setImage(id === "none" ? undefined : tileUrl(id));
  }, [id]);
  return (
    <div className={`bg-[var(--st-surface-2)] ${className}`} style={{ backgroundImage: image, backgroundSize: TILE * 2, imageRendering: "pixelated" }}>
      {children}
    </div>
  );
}
