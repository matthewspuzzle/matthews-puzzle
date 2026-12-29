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
  postman: Cell;
  /** Top-left cell of the Postman's 2×2 room. */
  room: Cell;
  doorText: Pair;
  answers: string[];
};

export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
export const passage = (lv: Level, a: Cell, b: Cell) => lv.open.has(`${a}-${b}`) || lv.open.has(`${b}-${a}`);

// ---- every level is seeded, so every visit is the same maze ----
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A maze with one 2×2 room set aside for the Postman. The room is kept out of the
 * carving, then joined to the maze by a single doorway.
 */
function generate(w: number, h: number, seed: number, corner: Cell) {
  const rnd = random(seed);
  const exit: Cell = [w - 1, 0];
  const door: Cell = [w - 1, 1];
  const start: Cell = [0, h - 1];
  const [rx, ry] = corner;
  const room: Cell[] = [[rx, ry], [rx + 1, ry], [rx, ry + 1], [rx + 1, ry + 1]];
  const inRoom = (c: Cell) => room.some((r) => same(r, c));
  const open = new Set<string>();
  const seen = new Set([`${start}`, `${exit}`, ...room.map((c) => `${c}`)]);
  const dist = new Map([[`${start}`, 0]]);
  const degree = new Map<string, number>();
  const stack: Cell[] = [start];
  const around = ([x, y]: Cell) =>
    ([[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]] as Cell[]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h);
  const join = (a: Cell, b: Cell) => {
    open.add(`${a}-${b}`);
    degree.set(`${a}`, (degree.get(`${a}`) ?? 0) + 1);
    degree.set(`${b}`, (degree.get(`${b}`) ?? 0) + 1);
  };
  while (stack.length) {
    const c = stack[stack.length - 1];
    const next = around(c).filter((n) => !seen.has(`${n}`));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(rnd() * next.length)];
    seen.add(`${n}`);
    join(c, n);
    dist.set(`${n}`, dist.get(`${c}`)! + 1);
    stack.push(n);
  }
  // one doorway, then the walls inside the room come down
  const ways = room.flatMap((r) =>
    around(r).filter((n) => !inRoom(n) && !same(n, exit) && !same(n, door) && !same(n, start)).map((n) => [n, r] as const),
  );
  const [outside, inside] = ways[Math.floor(rnd() * ways.length)];
  join(outside, inside);
  join(room[0], room[1]);
  join(room[2], room[3]);
  join(room[0], room[2]);
  join(room[1], room[3]);
  // the Postman stands across the room from the doorway
  const postman: Cell = [rx + (inside[0] === rx ? 1 : 0), ry + (inside[1] === ry ? 1 : 0)];

  const cells: Cell[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!same([x, y], exit) && !inRoom([x, y])) cells.push([x, y]);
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
  return { w, h, open, start, door, exit, typewriter, drawer, postman, room: corner, canPin };
}

function build(id: number, name: Pair, w: number, h: number, seed: number, corner: Cell, texts: Pair[], doorText: Pair, answers: string[]): Level {
  const { canPin, ...maze } = generate(w, h, seed, corner);
  // the first note is close to the start, the rest are spread deeper into the maze
  const notes = texts.map((text, i) => ({
    cell: canPin[Math.min(canPin.length - 1, Math.floor((i * (canPin.length - 1)) / Math.max(1, texts.length - 1)))],
    text,
  }));
  return { id, name, ...maze, notes, doorText, answers };
}

// level one keeps its two notes: one by the start, one by the door
function first(): Level {
  const lv = build(
    1,
    ["How Did We End Up Here?", "我們是如何來到這裡的？"],
    10,
    7,
    1,
    [3, 1],
    [
      ["How did we end up here?", "我們是如何來到這裡的？"],
      ["A door may be hiding somewhere around here.", "附近某個地方也許藏著一扇門。"],
    ],
    ["Compute 2 + 2", "請算出 2 + 2"],
    ["4"],
  );
  const { canPin } = generate(lv.w, lv.h, 1, lv.room);
  const far = (c: Cell) => Math.abs(c[0] - lv.door[0]) + Math.abs(c[1] - lv.door[1]);
  lv.notes[1].cell = canPin.filter((c) => !same(c, lv.notes[0].cell)).sort((a, b) => far(a) - far(b))[0];
  return lv;
}

export const LEVELS: Level[] = [
  first(),
  build(
    2,
    ["Count After Count", "一數再數"],
    11,
    7,
    2024,
    [5, 2],
    [
      ["Count, then count more, then count again.", "數完再數，數完還要數。"],
      ["To multiply is to add over and over.", "所謂乘法，就是一遍又一遍地相加。"],
      ["Past 20 the mind quits, while books carry on.", "超過 20 心智便投降，書本卻能繼續。"],
      ["Counting 43,721 would take plenty of fingers.", "要數到 43,721，手指可得很多。"],
    ],
    ["What is 1,050,171,368 × 43,721", "請算出 1,050,171,368 × 43,721"],
    ["45914542380328"],
  ),
  build(
    3,
    ["Large or Little", "是大還是小"],
    12,
    8,
    77,
    [4, 4],
    [
      ["Six seems fairly small. Are you sure?", "六看起來挺小，你確定嗎？"],
      ["One length can be written with a larger number.", "同樣的長度，可以寫成更大的數字。"],
      ["1 in = 2.54 cm", "1 in = 2.54 cm"],
      ["A number missing its unit is half an idea.", "缺了單位的數字，意思只說了一半。"],
      ["You feed in inches. What do you get back?", "放進去的是英寸，拿回來的是什麼？"],
    ],
    ["Convert 6 in into cm", "請將 6 in 換算成 cm"],
    ["15.24 cm"],
  ),
];
