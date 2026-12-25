// The one catalog of paid programs, in shelf order. Prices are integer cents so
// the checkout pass can reuse this file as it is. Ids are the stable program ids
// used by routes and ownership records; never rename one.
// Temporary storefront display. Program access is checked separately.
export const SHOW_FREE_PROGRAM_PRICES = true;

export const PAID_PROGRAMS = [
  {
    id: "signal-room",
    name: "Signal Room",
    priceCents: 50,
    icon: "/icons/signal-room.svg",
    blurb: "Hear the recordings, read the papers, and correct the station log.",
    note: "The first transmission remains free.",
  },
  {
    id: "mothlight",
    name: "Mothlight",
    priceCents: 25,
    icon: "/icons/mothlight.svg",
    blurb: "Guide a moth from light to light.",
  },
  {
    id: "photo-booth",
    name: "Photo Booth",
    priceCents: 50,
    icon: "/icons/photo-booth.svg",
    blurb: "Take four timed shots and save a monochrome strip.",
  },
  {
    id: "pattern-maker",
    name: "Pattern Maker",
    priceCents: 25,
    icon: "/icons/pattern-maker.svg",
    blurb: "Draw one tile and turn it into a repeating pattern.",
  },
  {
    id: "last-kick",
    name: "Last Kick",
    priceCents: 50,
    icon: "/icons/last-kick.svg",
    blurb: "One ball, seven places, and one last penalty.",
  },
];

export const PAID_IDS = PAID_PROGRAMS.map((program) => program.id);
export const COLLECTION_TOTAL_CENTS = PAID_PROGRAMS.reduce((sum, program) => sum + program.priceCents, 0);

export const isPaidProgram = (id) => PAID_IDS.includes(id);
export const findPaidProgram = (id) => PAID_PROGRAMS.find((program) => program.id === id) ?? null;

/** 50 -> "50¢", 200 -> "$2". */
export function formatPrice(cents) {
  return cents % 100 === 0 ? `$${cents / 100}` : cents < 100 ? `${cents}¢` : `$${(cents / 100).toFixed(2)}`;
}