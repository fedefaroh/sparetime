// Radio's stations, in the order they sit on the dial. What each one sounds like is in
// radio-sounds.js and its picture in radio-draw.js. No React, no sound.
export const STATIONS = [
  { id: "rain-window", name: "Rain Window", about: "Rain on the glass, and a slow piano in the next room.", use: "Reading" },
  { id: "late-sun", name: "Late Sun", about: "Warm, unhurried chords with a light rhythm.", use: "Afternoons" },
  { id: "after-hours", name: "After Hours", about: "Low, sparse notes in a dim room.", use: "Late nights" },
  { id: "night-train", name: "Night Train", about: "Wheels on the track, and a horn far ahead.", use: "Drifting off" },
  { id: "low-tide", name: "Low Tide", about: "Slow waves, and a harbor bell now and then.", use: "Calming down" },
  { id: "corner-table", name: "Corner Table", about: "A café around you: murmurs, cups, the door.", use: "Company" },
  { id: "hearth", name: "Hearth", about: "A fire indoors, and the wind kept outside.", use: "Cold evenings" },
  { id: "long-grass", name: "Long Grass", about: "Crickets, and a light breeze over the field.", use: "Summer nights" },
  { id: "even-air", name: "Even Air", about: "One soft, steady hush. Nothing else happens.", use: "Focus or sleep" },
  { id: "alder-street", name: "Alder Street", about: "An old station at night: chimes, notices, long quiets.", use: "Atmosphere" },
];

export const findStation = (id) => STATIONS.find((station) => station.id === id) ?? null;
export const stationIndex = (id) => STATIONS.findIndex((station) => station.id === id);

export const RADIO_KEY = "sparetime.radio";
export const START = Object.freeze({ station: STATIONS[0].id, volume: 0.8 });

/** The remembered station and volume; anything missing or damaged falls back to the start. */
export function parseRadio(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Damaged text is treated as nothing remembered.
  }
  const { station, volume } = saved ?? {};
  return {
    station: findStation(station) ? station : START.station,
    volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : START.volume,
  };
}
export const radioText = ({ station, volume }) => JSON.stringify({ version: 1, station, volume });

/** Minutes the sleep timer offers. */
export const SLEEP_CHOICES = [15, 30, 60];

// The dial has ten marks from one station to the next. Within two of a station it comes in clearly.
export const DIAL_GAP = 10;
export const DIAL_END = (STATIONS.length - 1) * DIAL_GAP;
const CLEAR = 2;

/** Where the dial is: { index: the nearest station, clear: whether it comes in }. */
export function readDial(position) {
  const index = Math.min(STATIONS.length - 1, Math.max(0, Math.round(position / DIAL_GAP)));
  return { index, clear: Math.abs(position - index * DIAL_GAP) <= CLEAR };
}
