import { useState } from "react";
import Choices from "@/components/sparetime/bulletin/Choices";
import Picture from "@/components/sparetime/bulletin/Picture";
import { drawnPicture } from "@/lib/bulletin";
import { PICTURE_GROUPS } from "@/lib/bulletin-pictures";
import { packed } from "@/lib/bulletin-shares";
import { DRAWING_KEY, isDrawing } from "@/lib/pixel-draw-store";
import { readStoredString } from "@/lib/storage";

const show = (list) => list.map(({ id, name }) => ({ id, name, show: <Picture id={id} /> }));
const GROUPS = PICTURE_GROUPS.map(({ name, pictures }) => ({ name, options: show(pictures) }));

/** Choosing a picture, group by group, or hanging up what's in Pixel Draw. */
export default function PictureChoice({ chosen, onChoose }) {
  const [drawing] = useState(() => { const cells = readStoredString(DRAWING_KEY) ?? ""; return isDrawing(cells) && cells.includes("1") ? `drawing:${packed(cells)}` : null; });
  const own = [drawnPicture(chosen) ? { id: chosen, name: "Hanging now" } : null, drawing && drawing !== chosen ? { id: drawing, name: "In Pixel Draw" } : null].filter(Boolean);
  const mine = <Choices label="Your own drawing" note={own.length ? null : "Draw something in Pixel Draw and it can hang here."} name="bulletin-picture" options={show(own)} chosen={chosen} onChoose={onChoose} />;
  return (
    <>
      {own.length ? mine : null}
      {GROUPS.map(({ name, options }) => <Choices key={name} label={name} name="bulletin-picture" options={options} chosen={chosen} onChoose={onChoose} />)}
      {own.length ? null : mine}
    </>
  );
}
