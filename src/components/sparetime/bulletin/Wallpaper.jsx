import { forwardRef, useEffect, useState } from "react";
import { DARK_TILES, TILE, drawTile } from "@/lib/bulletin-art";
import { drawPlaster } from "@/lib/bulletin-wall";
import { pieceUrl } from "@/lib/piece";

const INKS = { ink: "#161616", soft: "#8b8b8b", faint: "#b2b2b2", paper: "#d2d2d2", surface: "#e9e9e9" }, DARK = { ink: "#1b1b1b", soft: "#4c4c4c", faint: "#6d6d6d", paper: "#d2d2d2", surface: "#a6a6a6" };
const made = new Map(); // each tile is drawn once
function tileUrl(id) {
  if (id === "none" && !made.has(id)) made.set(id, pieceUrl(drawPlaster()));
  if (!made.has(id)) {
    const canvas = document.createElement("canvas");
    canvas.width = TILE;
    canvas.height = TILE;
    drawTile(canvas.getContext("2d"), DARK_TILES.includes(id) ? DARK : INKS, id);
    made.set(id, `url(${canvas.toDataURL()})`);
  }
  return made.get(id);
}

/** Papers what is inside it with one of the wallpapers. With "none" it is bare plaster. */
export default forwardRef(function Wallpaper({ id, className = "", children }, ref) {
  const [image, setImage] = useState(undefined);
  useEffect(() => {
    setImage(tileUrl(id));
  }, [id]);
  return (
    <div ref={ref} className={className} style={{ backgroundImage: image, backgroundSize: `calc(var(--u, 1) * ${id === "none" ? 192 : TILE * 2}px)` }}>
      {children}
    </div>
  );
});
