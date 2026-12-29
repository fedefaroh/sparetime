import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { TAKES, TRAIN } from "@/hooks/useHighStreet";
import { HIGH, LINED, MAP, WIDE, chimneys, drawBanner, drawMap, drawPeople, drawTown, placeAt, spot } from "@/lib/high-street-draw";
import { dayOf, isIn, newsOf, ratesAt } from "@/lib/high-street-rules";
import { about } from "@/lib/high-street-talk";
import { Light } from "@/lib/night-drive-light";

const EVERY = 45; // thousandths between one picture and the next

/** A shop part of the way through changing: the old one is still there below the shutter, or ahead of the brush. Says where the painter is. */
function changing(p, { kind, at, old, from }, now) {
  const [x, y, w, h] = spot(at).box;
  const along = Math.min(1, (now - from) / TAKES[kind]);
  const done = 1 - (1 - along) ** 2;
  const [top, right, left] = [Math.max(0, y - 20), Math.min(WIDE, x + w + 6), Math.max(0, x - 6)];
  const before = (fromX, toY) => {
    for (let row = top; row < toY; row += 1) p.level.set(old.level.subarray(row * WIDE + fromX, row * WIDE + right), row * WIDE + fromX);
  };
  if (kind === "open") {
    const shutter = Math.round(y + h - done * h);
    before(left, shutter);
    p.rect(x + 1, shutter - 2, w - 2, 2, 0.95);
    return null;
  }
  const brush = Math.round(x + done * w);
  if (brush < right) before(Math.max(0, brush), y + h);
  return { x: brush, y: y + h - 8, age: (now - from) / 1000 };
}

/** The street. `scene` is from createScene, and is looked at each time it's drawn. `idle` is a street to show when nobody's playing. */
export default function Picture({ scene, idle, label, onPlace, banner = false }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const mapRef = useRef(null);
  const picture = useMemo(() => new Light(WIDE, HIGH), []);
  const map = useMemo(() => new Light(...MAP), []);
  const shown = useRef({ key: "", day: null, last: 0 });

  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const now = performance.now();
    const { g } = scene;
    // Shops whose owner has just gone are still theirs until the last shutter's down.
    const street = scene.leaving ? { ...g, shops: { ...g.shops, ...scene.leaving } } : (g ?? idle);
    const at = shown.current;
    // The light goes a little at a time, and starts from the hour it is. The next morning is simply there.
    const to = g ? dayOf(g) : 0.04;
    at.day = reduceMotion || at.day === null || to < at.day || Math.abs(to - at.day) < 0.002 ? to : at.day + (to - at.day) * 0.05;
    const day = Math.round(at.day * 48) / 48;
    const sky = (g && !g.over && newsOf(g).sky) || "clear";
    const key = JSON.stringify([street.shops, day, sky, scene.shut && [...scene.shut], ratesAt(street)]);
    if (key !== at.key) {
      at.key = key;
      scene.town = drawTown(street, day, sky, (id) => Boolean(scene.shut?.has(id)));
      if (banner) drawBanner(scene.town);
    }
    picture.level.set(scene.town.level);
    const painter = scene.change ? changing(picture, scene.change, now) : null;
    drawPeople(picture, {
      people: g ? g.seats.map((seat, i) => ({ seat: i, name: seat.figure, far: scene.far[i], moving: scene.moving === i, turn: !g.over && g.turn === i, out: !isIn(seat) })) : [],
      ways: scene.ways.map((way) => ({ at: way.to, label: String(way.steps), on: scene.hot === way.to })),
      look: scene.looking, time: reduceMotion ? 0 : now / 1000, sky, day, bus: scene.bus, coming: scene.train ? Math.min(1, (now - scene.train) / TRAIN) : null, down: Boolean(g && !g.over && g.seats.some((seat) => seat.wait)), calm: reduceMotion, smoke: chimneys(street), painter,
      tags: scene.tags.map((tag) => ({ ...tag, age: Math.max(0, (now - tag.born) / 1000) })),
    });
    picture.show(context);
    const box = boxRef.current;
    drawMap(map, { g: street, far: g ? scene.far : [], ways: scene.ways, hot: scene.hot, turn: g && !g.over ? g.turn : null, view: [box.scrollLeft / box.scrollWidth, box.clientWidth / box.scrollWidth], time: reduceMotion ? 0 : now / 1000 });
    map.show(mapRef.current.getContext("2d"));
  }, [scene, idle, picture, map, reduceMotion, banner]);
  useEffect(draw); // whatever has just been said or pressed
  useGameLoop({
    running: !reduceMotion,
    onStep() {},
    onDraw() {
      const now = performance.now();
      if (now - shown.current.last < EVERY) return;
      shown.current.last = now;
      draw();
    },
  });

  // The town is wider than the screen, and goes along with whoever's walking.
  useEffect(() => {
    scene.follow = (at, smooth = true) => {
      const box = boxRef.current;
      if (!box || box.scrollWidth <= box.clientWidth + 2) return;
      box.scrollTo({ left: (spot(at).x / WIDE) * box.scrollWidth - box.clientWidth / 2, behavior: smooth ? "smooth" : "auto" });
    };
    const { g } = scene;
    scene.follow(g ? g.seats[g.turn].at : LINED, false);
    return () => {
      scene.follow = () => {};
    };
  }, [scene]);

  const placeOf = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    return placeAt(((event.clientX - box.left) / box.width) * WIDE, ((event.clientY - box.top) / box.height) * HIGH);
  };
  const point = (place) => {
    const canvas = canvasRef.current;
    const choice = scene.ways.some((way) => way.to === place);
    scene.looking = place < 0 || choice ? null : place;
    if (scene.ways.length) scene.hot = choice ? place : null;
    canvas.classList.toggle("st-hand", place >= 0);
    canvas.title = about(scene.g, place);
    if (reduceMotion) draw();
  };
  /** The map goes to wherever on it was pressed. */
  const goTo = (event) => {
    const [box, small] = [boxRef.current, mapRef.current.getBoundingClientRect()];
    box.scrollTo({ left: ((event.clientX - small.left) / small.width) * box.scrollWidth - box.clientWidth / 2, behavior: reduceMotion ? "auto" : "smooth" });
  };
  return (
    <>
    <div ref={boxRef} className="st-street-town" onScroll={reduceMotion ? draw : undefined}>
      <canvas
        ref={canvasRef}
        width={WIDE}
        height={HIGH}
        role="img"
        aria-label={label}
        onClick={(event) => onPlace?.(placeOf(event))}
        onPointerMove={(event) => point(placeOf(event))}
        onPointerLeave={() => point(-1)}
      />
    </div>
    <canvas ref={mapRef} width={MAP[0]} height={MAP[1]} title="The whole town. Press it to look there." aria-hidden="true" onClick={goTo} className="st-hand st-street-map" />
    </>
  );
}
