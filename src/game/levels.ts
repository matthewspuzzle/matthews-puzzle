import type { Pair } from "./i18n";

export type Cell = [number, number];
/** `side` is the wall the note hangs on; the north wall if omitted. */
export type Note = { cell: Cell; text: Pair; side?: "up" | "right" };
export type Level = {
  id: number;
  name: Pair;
  w: number;
  h: number;
  open: Set<string>;
  start: Cell;
  door: Cell; // the door is on the north side of this cell
  exit: Cell;
  notes: Note[];
  typewriter: Cell;
  drawer: Cell;
  doorText: Pair;
  answers: string[];
};

export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
export const passage = (lv: Level, a: Cell, b: Cell) => lv.open.has(`${a}-${b}`) || lv.open.has(`${b}-${a}`);

// ---- level one: the original maze ----
const ORIGINAL =
  "04-03 03-02 02-01 01-00 00-10 10-11 11-12 12-13 13-23 23-24 24-14 24-34 34-44 44-43 43-42 42-52 52-62 62-61 61-51 51-41 41-31 31-32 32-22 22-21 21-20 20-30 30-40 40-50 32-33 62-63 63-64 64-54 54-53";

const one: Level = {
  id: 1,
  name: ["How Did We Get Here?", "我們是怎麼到這裡的？"],
  w: 7,
  h: 5,
  open: new Set(ORIGINAL.split(" ").map((p) => p.split("-").map((c) => `${c[0]},${c[1]}`).join("-"))),
  start: [0, 4],
  door: [6, 1],
  exit: [6, 0],
  notes: [
    { cell: [0, 0], text: ["How did we get here?", "我們是怎麼到這裡的？"] },
    // where the way to the door turns left
    { cell: [6, 2], side: "right", text: ["There might be a door somewhere out here.", "這外面某處或許有一扇門。"] },
  ],
  typewriter: [1, 4],
  drawer: [3, 3],
  doorText: ["Calculate 2 + 2", "計算 2 + 2"],
  answers: ["4"],
};

// ---- generated levels: seeded, so every visit is the same maze ----
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generate(w: number, h: number, seed: number) {
  const rnd = random(seed);
  const exit: Cell = [w - 1, 0];
  const door: Cell = [w - 1, 1];
  const start: Cell = [0, h - 1];
  const open = new Set<string>();
  const seen = new Set([`${start}`, `${exit}`]);
  const dist = new Map([[`${start}`, 0]]);
  const degree = new Map<string, number>();
  const stack: Cell[] = [start];
  const around = ([x, y]: Cell) =>
    ([[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]] as Cell[]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h);
  while (stack.length) {
    const c = stack[stack.length - 1];
    const next = around(c).filter((n) => !seen.has(`${n}`));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(rnd() * next.length)];
    seen.add(`${n}`);
    open.add(`${c}-${n}`);
    dist.set(`${n}`, dist.get(`${c}`)! + 1);
    degree.set(`${c}`, (degree.get(`${c}`) ?? 0) + 1);
    degree.set(`${n}`, (degree.get(`${n}`) ?? 0) + 1);
    stack.push(n);
  }
  const cells: Cell[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!same([x, y], exit)) cells.push([x, y]);
  cells.sort((a, b) => dist.get(`${a}`)! - dist.get(`${b}`)!);
  const deadEnds = cells.filter((c) => degree.get(`${c}`) === 1 && !same(c, start) && !same(c, door));
  const typewriter = deadEnds[0];
  const drawer = deadEnds[1];
  const canPin = cells.filter(
    (c) =>
      !same(c, door) &&
      !same(c, typewriter) &&
      !same(c, drawer) &&
      !(open.has(`${c}-${[c[0], c[1] - 1]}`) || open.has(`${[c[0], c[1] - 1]}-${c}`)),
  );
  return { w, h, open, start, door, exit, typewriter, drawer, canPin };
}

function build(id: number, name: Pair, w: number, h: number, seed: number, texts: Pair[], doorText: Pair, answers: string[]): Level {
  const { canPin, ...maze } = generate(w, h, seed);
  // the first note is close to the start, the rest are spread deeper into the maze
  const notes = texts.map((text, i) => ({
    cell: canPin[Math.min(canPin.length - 1, Math.floor((i * (canPin.length - 1)) / Math.max(1, texts.length - 1)))],
    text,
  }));
  return { id, name, ...maze, notes, doorText, answers };
}

export const LEVELS: Level[] = [
  one,
  build(
    2,
    ["Counting and Counting", "數了又數"],
    9,
    6,
    2024,
    [
      ["Counting, and counting, and counting.", "數了又數，數了又數。"],
      ["Multiplying is only adding, many many times.", "乘法只是加法，加很多很多次。"],
      ["The mind gives up after 20. Books do not.", "心智超過 20 就放棄了。書本不會。"],
      ["43,721 is a lot of fingers.", "43,721 要很多根手指。"],
    ],
    ["Calculate 1,050,171,368 × 43,721", "計算 1,050,171,368 × 43,721"],
    ["45914542380328"],
  ),
  build(
    3,
    ["How Big, How Small", "多大，多小"],
    10,
    7,
    77,
    [
      ["Six is not very big. Or is it?", "六不算大。還是其實很大？"],
      ["The same length can wear a bigger number.", "同一段長度可以穿上更大的數字。"],
      ["1 in = 2.54 cm", "1 in = 2.54 cm"],
      ["A number without its unit is half a thought.", "沒有單位的數字只是半個想法。"],
      ["Inches go in. What comes out?", "英寸進去。出來的是什麼？"],
    ],
    ["Convert 6 in to cm", "把 6 in 換算成 cm"],
    ["15.24 cm"],
  ),
];
