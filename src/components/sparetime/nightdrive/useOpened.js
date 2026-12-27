import { useEffect, useState } from "react";
import { unpack } from "@/lib/night-drive-prints";

const opened = new WeakMap(); // what each kept photograph turned out to be, so it's only unpacked once
const open = (print) => {
  if (!opened.has(print)) opened.set(print, unpack(print).catch(() => null));
  return opened.get(print);
};

/** Kept photographs, ready to draw: { width, height, tones } for each, or null for one that's damaged. Empty until they are. */
export function useOpened(prints) {
  const [pictures, setPictures] = useState([]);
  useEffect(() => {
    let wanted = true;
    Promise.all(prints.map(open)).then((next) => wanted && setPictures(next));
    return () => {
      wanted = false;
    };
  }, [prints]);
  return pictures;
}
