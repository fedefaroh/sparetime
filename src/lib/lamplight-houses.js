// Made by scripts/lamplight/make.mjs. Thirty houses in five places, each solved by reasoning alone.
export const PLACES = [
  {
    "id": "cottages",
    "name": "The cottages",
    "line": "Small and quick, to get your eye in.",
    "size": 6,
    "houses": [
      {
        "id": "cottages-1",
        "name": "Fern Cottage",
        "plan": "0....#..#1........0....1#2..1#......"
      },
      {
        "id": "cottages-2",
        "name": "The Gatehouse",
        "plan": "......#.#1.1..0#..........10....#1.."
      },
      {
        "id": "cottages-3",
        "name": "Low End",
        "plan": "#1..1#..............0#...#1#2......."
      },
      {
        "id": "cottages-4",
        "name": "The Potting Shed",
        "plan": ".............1##3...12........##..##"
      },
      {
        "id": "cottages-5",
        "name": "Number One",
        "plan": "#....#..............#2..#....01.##.1"
      },
      {
        "id": "cottages-6",
        "name": "Weaver’s",
        "plan": "#.##.#2....#............1#..2#......"
      }
    ]
  },
  {
    "id": "street",
    "name": "Alder Street",
    "line": "The shops, after closing.",
    "size": 7,
    "houses": [
      {
        "id": "street-1",
        "name": "The Bakery",
        "plan": "#.....##.3.1.1..#.1.......................01...0#"
      },
      {
        "id": "street-2",
        "name": "The Clock Shop",
        "plan": "0.....#..1.0....#.3.........0.....##.1.#.#......."
      },
      {
        "id": "street-3",
        "name": "The Post Office",
        "plan": "...............##.20..#...0.2.#.#.1.........###.."
      },
      {
        "id": "street-4",
        "name": "The Barber",
        "plan": ".........0.1.........1#...###.....###.#.3#......."
      },
      {
        "id": "street-5",
        "name": "The Corner Café",
        "plan": ".1#.1#..#1.#1..........1.#.................1.1.#."
      },
      {
        "id": "street-6",
        "name": "The Reading Room",
        "plan": "0#...##...#...2.....1...1.............0....#.#.0."
      }
    ]
  },
  {
    "id": "farm",
    "name": "Across the fields",
    "line": "Bigger rooms, and longer beams.",
    "size": 8,
    "houses": [
      {
        "id": "farm-1",
        "name": "The Dairy",
        "plan": "..0###..#......3................00....2#.........0....#...#..2.."
      },
      {
        "id": "farm-2",
        "name": "The Forge",
        "plan": "..0..#...#....0.........1.###0.1..#..2.....................2#..."
      },
      {
        "id": "farm-3",
        "name": "The Mill",
        "plan": "0......#..2..#............2..2..................0..03..###....##"
      },
      {
        "id": "farm-4",
        "name": "The Boathouse",
        "plan": "..........2..1............3..2...1.3#.#..........2....#...####.."
      },
      {
        "id": "farm-5",
        "name": "The Long Barn",
        "plan": ".#....1....21...0......2..0..#.....#3.....0..3...........0....#."
      },
      {
        "id": "farm-6",
        "name": "Orchard House",
        "plan": ".#....#..2....1...........2..3.....12...........#......#..##10.."
      }
    ]
  },
  {
    "id": "hill",
    "name": "Up the hill",
    "line": "Look one step ahead.",
    "size": 9,
    "houses": [
      {
        "id": "hill-1",
        "name": "The School",
        "plan": "#.......1..........1.....1...1...2....1#.11..#.......2..........##...1#..2.....#."
      },
      {
        "id": "hill-2",
        "name": "The Chapel",
        "plan": "...1.#................3.......#.#...2.......1..#...4...#.#.#.3....2.#...#.......#"
      },
      {
        "id": "hill-3",
        "name": "The Surgery",
        "plan": ".........11.....01.2.....#...2...1..0...#...0..........#.....2...2...#.....1.3..."
      },
      {
        "id": "hill-4",
        "name": "The Observatory",
        "plan": "...........1#.01....1...2.....3.#...1...#...#..#...#...2..#..2...2...3..........."
      },
      {
        "id": "hill-5",
        "name": "The Old Library",
        "plan": "..1...#..2.......2...2.2...#.......#.#1...#1...#...#............1.....0....0.1..."
      },
      {
        "id": "hill-6",
        "name": "The Transmitter Hut",
        "plan": "0.......#...2.#...#..#.#..2.#.....1.....#.....2.....#.....3.....2.....#....#.2..."
      }
    ]
  },
  {
    "id": "hotel",
    "name": "The Valley Hotel",
    "line": "Six floors, from the cellar up.",
    "size": 10,
    "houses": [
      {
        "id": "hotel-1",
        "name": "The Cellar",
        "plan": "............##..#0..0........0....03.......#..#.....#....2..0.1....1.0...........2......2...2....#.."
      },
      {
        "id": "hotel-2",
        "name": "The Lobby",
        "plan": "....0#.....0......2..#.2##2.#.............2.#1.#...............#101................0..1............."
      },
      {
        "id": "hotel-3",
        "name": "The First Floor",
        "plan": "...........#..20..#...........1........#...0..#...1........#...0..3....1......1...........###....##1"
      },
      {
        "id": "hotel-4",
        "name": "The Second Floor",
        "plan": "..1....#.....1..0...1#.#..#.110........1...2..#................2..#.................1#......2....1.."
      },
      {
        "id": "hotel-5",
        "name": "The Third Floor",
        "plan": "...........#1....#2.......................1.#0.0.............#......1..#.#..3.#.2........1..10..##.."
      },
      {
        "id": "hotel-6",
        "name": "The Attic",
        "plan": ".#......2....2..#.............###....1##....21.....2#....#2...........2........1..0....0............"
      }
    ]
  }
];
export const HOUSES = PLACES.flatMap(({ id: place, houses }) => houses.map((house) => ({ ...house, place })));
export const findHouse = (id) => HOUSES.find((house) => house.id === id) ?? null;
