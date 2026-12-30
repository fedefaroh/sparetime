// The free profile pictures, by group. They are drawn in bulletin-portraits.js, and the smaller, older ones in bulletin-art.js. An id is kept
// with every profile, so one that has been released is never renamed or removed.
export const PICTURE_GROUPS = [
  { name: "Neighbors", pictures: [["bear", "Bear in a good jumper"], ["raincoat", "Fox in a raincoat"], ["spectacles", "Owl with spectacles"], ["scarf", "Hare in a scarf"], ["headphones", "Cat with headphones"], ["badger", "Badger, dressed for it"], ["frog", "Frog in a straw hat"], ["flatcap", "Dog in a flat cap"]] },
  { name: "Around the valley", pictures: [["storm", "Storm over Alder Street"], ["viaduct", "Train on the viaduct"], ["orchard", "The orchard"], ["skater", "Skating on the lake"], ["platform", "Last train’s platform"], ["airfield", "The airfield"], ["wet-street", "High Street in the rain"], ["deer", "Deer in the forest"]] },
  { name: "Kept on a shelf", pictures: [["knight", "Knight, mid-game"], ["tea", "Tea for one"], ["guitar", "Old guitar"], ["flowers", "Flowers in a jar"], ["by-candle", "Reading by candle"], ["falcon", "Falcon"], ["night-road", "The night road"], ["bottled", "Ship in a bottle"]] },
  { name: "By the window", pictures: [["lamp", "Reading lamp"], ["mug", "Mug on a wet night"], ["cat", "Cat and moon"], ["plant", "House plant"], ["radio", "Radio"], ["fishbowl", "Goldfish"]] },
  { name: "Outside", pictures: [["moon", "Moon over water"], ["house", "House on the hill"], ["umbrella", "Walking in the rain"], ["lighthouse", "Lighthouse"], ["boat", "Sailing boat"], ["train", "Night train"]] },
  { name: "Creatures", pictures: [["moth", "Moth"], ["owl", "Owl"], ["fox", "Fox in the snow"], ["crow", "Crow"], ["hare", "Hare at sunrise"], ["whale", "Whale"]] },
  { name: "Things kept", pictures: [["key", "Key to room B"], ["cassette", "Cassette"], ["record", "Record player"], ["telescope", "Telescope"], ["typewriter", "Typewriter"], ["globe", "Snow globe"]] },
  { name: "Machines", pictures: [["telephone", "Telephone"], ["television", "Television"], ["computer", "Quiet little computer"], ["camera", "Camera"], ["clock", "Alarm clock"], ["microphone", "Microphone"]] },
  { name: "After dark", pictures: [["comet", "Comet"], ["lantern", "Lantern"], ["diner", "All-night diner"], ["streetlamp", "Snow in the lamplight"], ["fireflies", "Fireflies"], ["bat", "Bat"]] },
].map(({ name, pictures }) => ({ name, pictures: pictures.map(([id, title]) => ({ id, name: title })) }));

export const PICTURES = PICTURE_GROUPS.flatMap(({ pictures }) => pictures);
export const PICTURE_IDS = PICTURES.map(({ id }) => id);
export const FIRST_PICTURE = "radio";
