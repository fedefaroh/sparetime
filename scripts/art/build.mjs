// Draws every cover, icon and mouse pointer into public/. Run it after changing the art: node scripts/art/build.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { COVERS } from "./covers.mjs";
import { APP_STORE_PROGRAMS } from "../../src/lib/app-catalog.js";
import { CLEAR as NOTHING, drawBase, drawShelf, drawThings } from "./cabinet.mjs";
import { drawDeck } from "./deck.mjs";
import { drawInside } from "./insides.mjs";
import { CURSORS, INK, SIZE as POINTER } from "./cursors.mjs";
import { I, ICONS, L, M, SIZE } from "./icons.mjs";
import { PixelBuffer, save } from "./kit.mjs";

const folder = (name) => new URL(`../../public/${name}/`, import.meta.url);
mkdirSync(folder("covers"), { recursive: true });
// Four screen pixels to one drawn pixel, so a cover stays clean at the sizes the App Store shows.
for (const [id, draw] of Object.entries(COVERS)) {
  const picture = new PixelBuffer(160, 120);
  draw(picture);
  save(new URL(`${id}.png`, folder("covers")), picture, 4);
}

mkdirSync(folder("cards"), { recursive: true });
save(new URL("deck.png", folder("cards")), drawDeck(), 4);

mkdirSync(folder("insides"), { recursive: true });
for (const { id, name } of APP_STORE_PROGRAMS) save(new URL(`${id}.png`, folder("insides")), drawInside(id, name, COVERS[id]), 4);

mkdirSync(folder("home"), { recursive: true });
save(new URL("shelf.png", folder("home")), drawShelf(), 2);
save(new URL("base.png", folder("home")), drawBase(), 2);
save(new URL("things.png", folder("home")), drawThings().picture, 2, NOTHING);

const STRENGTH = { [I]: 1, [M]: 0.5, [L]: 0.14 };
for (const [id, draw] of Object.entries(ICONS)) {
  const picture = new PixelBuffer(SIZE, SIZE);
  draw(picture);
  const paths = Object.entries(STRENGTH).map(([value, opacity]) => {
    let d = "";
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const from = x;
        while (x < SIZE && picture.pixels[y * SIZE + x] === Number(value)) x += 1;
        if (x > from) d += `M${from} ${y}h${x - from}v1h-${x - from}z`;
      }
    }
    return d && `<path${opacity < 1 ? ` opacity="${opacity}"` : ""} d="${d}"/>`;
  });
  writeFileSync(new URL(`${id}.svg`, folder("icons")), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" shape-rendering="crispEdges">${paths.join("")}</svg>\n`);
}

// A gray that no pointer uses stands for see-through.
const CLEAR = 1;
mkdirSync(folder("cursors"), { recursive: true });
for (const [id, grid] of Object.entries(CURSORS)) {
  const picture = new PixelBuffer(POINTER, POINTER);
  grid.forEach((row, y) => row.forEach((ink, x) => picture.set(x, y, ink ? INK[ink] : CLEAR)));
  save(new URL(`${id}.png`, folder("cursors")), picture, 2, CLEAR);
}
