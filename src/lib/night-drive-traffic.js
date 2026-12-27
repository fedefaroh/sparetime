// The other people out tonight, in Just Drive. They keep to their side and drive home. No React.
import { hitCar } from "./night-drive.js";
import { along, findRoad } from "./night-drive-roads.js";

const LANE = 2.1; // metres from the middle
const [LONG, WIDE] = [4.3, 1.66]; // how near two cars are when they touch
const CARS_OUT = ["wren", "alderman", "parcel", "cab", "wren", "badger"];

const between = (road, from, to) => {
  const half = road.length / 2;
  return ((((to - from + half) % road.length) + road.length) % road.length) - half;
};

/** So many cars, spread round the road, none of them on top of you. Every other one is coming the other way. */
export function createTraffic(roadId, count, from = 0) {
  const road = findRoad(roadId);
  return Array.from({ length: count }, (_, i) => {
    const way = i % 2 ? 1 : -1;
    const usual = 12 + ((i * 7) % 5) * 1.3;
    return { car: CARS_OUT[(i * 5) % CARS_OUT.length], place: from + 60 + ((road.length - 120) * (i + 0.5)) / count, way, usual, speed: usual, across: way * LANE, facing: way > 0 ? 0 : Math.PI, braking: false };
  });
}

/** Moves them all a sixtieth of a second, and has them slow for bends, for each other and for you. */
export function stepTraffic(traffic, drive) {
  const road = findRoad(drive.road);
  for (const one of traffic) {
    const bend = Math.abs(along(road, road.bend, one.place + one.way * 14));
    let most = Math.min(one.usual, Math.sqrt((3.4 * Math.min(1, drive.world.grip)) / Math.max(bend, 0.002)));
    const room = (place, across) => {
      const ahead = between(road, one.place, place) * one.way;
      return ahead > 0 && Math.abs(across - one.across) < 2 ? ahead : Infinity;
    };
    const near = Math.min(room(drive.at, drive.across), ...traffic.map((other) => (other === one ? Infinity : room(other.place, other.across))));
    if (near < 26) most = Math.min(most, Math.max(0, (near - 7) * 0.8));
    one.braking = most < one.speed - 0.6;
    one.speed += Math.max(-0.12, Math.min(0.045, most - one.speed));
    one.place += one.way * one.speed * (1 / 60);
    // You and them.
    const gap = between(road, drive.at, one.place);
    const aside = one.across - drive.across;
    if (Math.abs(gap) < LONG && Math.abs(aside) < WIDE) hitCar(drive, one, gap, aside, LONG);
  }
}

/** Where they are, for drawing: as far along as you are, not as far along the map. */
export function seeTraffic(traffic, drive) {
  const road = findRoad(drive.road);
  return traffic.map((one) => ({ car: one.car, at: drive.at + between(road, drive.at, one.place), across: one.across, facing: one.facing, braking: one.braking }));
}
