// Logical pixels, shown at whole device-pixel scales only. Pure black and white.
export type Dir = "up" | "down" | "left" | "right";
export type Cell = [number, number];

export const COLS = 7;
export const ROWS = 5;
export const WIDTH = COLS * 32 + 8;
export const HEIGHT = ROWS * 32 + 8;
export const START: Cell = [0, 4];
export const DOOR_CELL: Cell = [6, 1];
export const EXIT: Cell = [6, 0];
/** A note is pinned to the wall you face from this cell. */
export const NOTE: { cell: Cell; dir: Dir } = { cell: [0, 0], dir: "up" };

export const DELTA: Record<Dir, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// The exit room has no link here: the door is its only way in.
const LINKS = new Set([
  "0,4-0,3", "0,3-0,2", "0,2-0,1", "0,1-0,0", "0,0-1,0", "1,0-1,1", "1,1-1,2", "1,2-1,3", "1,3-2,3",
  "2,3-2,4", "2,4-1,4", "2,4-3,4", "3,4-4,4", "4,4-4,3", "4,3-4,2", "4,2-5,2", "5,2-6,2", "6,2-6,1",
  "6,1-5,1", "5,1-4,1", "4,1-3,1", "3,1-3,2", "3,2-2,2", "2,2-2,1", "2,1-2,0", "2,0-3,0", "3,0-4,0",
  "4,0-5,0", "3,2-3,3", "6,2-6,3", "6,3-6,4", "6,4-5,4", "5,4-5,3",
]);
export const linked = (a: Cell, b: Cell) => LINKS.has(`${a}-${b}`) || LINKS.has(`${b}-${a}`);

// ---- the Mover: 16 x 20, O = white, X = black ----
const HEAD = {
  down: [
    ".......OO.......",
    "......O.........",
    "....OOOOOOOO....",
    "...OOOOOOOOOO...",
    "...OOOOOOOOOO...",
    "...OOXOOOOXOO...",
    "...OOXOOOOXOO...",
    "...OOOOOOOOOO...",
    "....OOOOOOOO....",
  ],
  up: [
    ".......OO.......",
    ".........O......",
    "....OOOOOOOO....",
    "...OOOOOOOOOO...",
    "...OOOOOOOOOO...",
    "...OOOOOOOOOO...",
    "...OOOOOOOOOO...",
    "...OOXXXXXXOO...",
    "....OOOOOOOO....",
  ],
  left: [
    "........OO......",
    ".......O........",
    ".....OOOOOOO....",
    "....OOOOOOOOO...",
    "...OOOOOOOOOO...",
    "...OXOOOOOOOO...",
    "..OOXOOOOOOOO...",
    "....OOOOOOOOO...",
    ".....OOOOOOO....",
  ],
};

const BODY = {
  front: [
    "......OOOO......",
    "....OOOOOOOO....",
    "...OXOOOOOOXO...",
    "..OOXOOOOOOXOO..",
    "..OOXOOOOOOXOO..",
    "..OO.OOOOOO.OO..",
    ".....OOOOOO.....",
  ],
  side: [
    [
      ".......OOO......",
      "......OOOOO.....",
      "......OOXOO.....",
      "......OOXOO.....",
      "......OOXOO.....",
      "......OOOOO.....",
      "......OOOOO.....",
    ],
    [
      ".......OOO......",
      "......OOOOO.....",
      ".....OXOOOO.....",
      "....OOXOOOOOO...",
      "...OO.OOOOOOOO..",
      "......OOOOO.....",
      "......OOOOO.....",
    ],
  ],
};

// frame 0 = stand, 1 = first stride, 2 = second stride
const LEGS_FRONT = [
  [".....OO..OO.....", ".....OO..OO.....", ".....OO..OO.....", "....OOO..OOO...."],
  [".....OO..OO.....", ".....OO..OO.....", ".....OO..OOO....", "....OOO........."],
  [".....OO..OO.....", ".....OO..OO.....", "....OOO..OO.....", ".........OOO...."],
];
const LEGS_SIDE = [
  [".......OOO......", ".......OO.......", ".......OO.......", ".....OOOO......."],
  [".....OOOOOO.....", "....OO....OO....", "...OO......OO...", "..OO.......OOO.."],
  ["......OOOOO.....", "......OO.OOO....", "......OO...OO...", "....OOO........."],
];

function sprite(dir: Dir, frame: number) {
  if (dir === "left" || dir === "right") {
    return [...HEAD.left, ...BODY.side[frame ? 1 : 0], ...LEGS_SIDE[frame]];
  }
  return [...HEAD[dir], ...BODY.front, ...LEGS_FRONT[frame]];
}

export interface Scene {
  x: number;
  y: number;
  dir: Dir;
  frame: number;
  bob: number;
  act: "knock" | "kick" | null;
  open: boolean;
  shake: number;
  drops: { cell: Cell; mark: string[] }[];
  birds: Bird[];
}

/** A Query Pigeon, in map pixels. frame 0 = perched, 1 and 2 = wings up and down. */
export interface Bird { x: number; y: number; frame: 0 | 1 | 2; flip: boolean }

export const PIGEON = [
  [".....OO..", "....OOXOO", "....OOO..", "OOOOOOO..", ".OOOOOO..", "..OOOO...", "...O.O..."],
  ["..O......", "..OO.OO..", "..OOOOXOO", "OOOOOOO..", ".OOOOOO..", ".........", "........."],
  [".........", ".....OO..", "....OOXOO", "OOOOOOO..", ".OOOOOO..", "..OOO....", "..OO....."],
];

export function drawWorld(g: CanvasRenderingContext2D, s: Scene) {
  const rect = (x: number, y: number, w: number, h: number, c = "#fff") => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  g.setTransform(1, 0, 0, 1, 0, 0);
  rect(0, 0, WIDTH, HEIGHT, "#000");
  g.setTransform(1, 0, 0, 1, s.shake, 0);

  // floor tiles
  for (let cx = 0; cx < COLS; cx++)
    for (let cy = 0; cy < ROWS; cy++) {
      const X = 4 + cx * 32, Y = 4 + cy * 32;
      rect(X + 5, Y + 6, 1, 1);
      rect(X + 24, Y + 11, 2, 1);
      rect(X + 11, Y + 25, 1, 1);
      rect(X + 27, Y + 27, 1, 1);
    }

  const brick = (x: number, y: number, w: number, h: number) => {
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + h; j++) {
        const mortar = j % 4 === 3 || (i + (Math.floor(j / 4) % 2) * 4) % 8 === 0;
        if (!mortar) rect(i, j, 1, 1);
      }
  };
  for (let cx = 0; cx < COLS; cx++)
    for (let cy = 0; cy < ROWS; cy++) {
      if (cx < COLS - 1 && !linked([cx, cy], [cx + 1, cy])) brick(34 + cx * 32, 2 + cy * 32, 4, 36);
      if (cy < ROWS - 1 && !linked([cx, cy], [cx, cy + 1])) brick(2 + cx * 32, 34 + cy * 32, 36, 4);
    }
  brick(0, 0, WIDTH, 4);
  brick(0, HEIGHT - 4, WIDTH, 4);
  brick(0, 4, 4, HEIGHT - 8);
  brick(WIDTH - 4, 4, 4, HEIGHT - 8);

  // the note on the wall
  const nx = 4 + NOTE.cell[0] * 32 + 10, ny = 4 + NOTE.cell[1] * 32 - 3;
  rect(nx - 1, ny - 1, 14, 12, "#000");
  rect(nx, ny, 12, 10);
  rect(nx + 5, ny, 2, 2, "#000");
  rect(nx + 2, ny + 4, 8, 1, "#000");
  rect(nx + 2, ny + 6, 6, 1, "#000");

  // the door, in the wall below the exit room
  const dx0 = 4 + DOOR_CELL[0] * 32, dy0 = 4 + DOOR_CELL[1] * 32 - 2;
  rect(dx0, dy0, 32, 4, "#000");
  brick(dx0, dy0, 8, 4);
  brick(dx0 + 24, dy0, 8, 4);
  const top = dy0 - 12;
  if (s.open) {
    rect(dx0 + 7, top, 2, 16);
    rect(dx0 + 23, top, 2, 16);
    rect(dx0 + 7, top, 18, 2);
    rect(dx0 + 10, top + 3, 2, 13); // door swung inwards
  } else {
    rect(dx0 + 7, top, 18, 17);
    rect(dx0 + 9, top + 2, 14, 15, "#000");
    rect(dx0 + 13, top + 2, 1, 15);
    rect(dx0 + 18, top + 2, 1, 15);
    rect(dx0 + 21, top + 12, 2, 2);
    // a sheet of paper is pinned to it, too small to read from here
    rect(dx0 + 11, top + 4, 10, 8);
    rect(dx0 + 13, top + 6, 6, 1, "#000");
    rect(dx0 + 13, top + 8, 4, 1, "#000");
    rect(dx0 + 15, top + 3, 2, 2, "#000");
  }

  // the Mover
  const rows = sprite(s.dir, s.frame);
  const flip = s.dir === "right";
  rows.forEach((row, j) => {
    for (let i = 0; i < 16; i++) {
      const c = row[flip ? 15 - i : i];
      if (c === "." || c === undefined) continue;
      const dy = j < 16 ? s.bob : 0;
      rect(s.x + i, s.y + j + dy, 1, 1, c === "O" ? "#fff" : "#000");
    }
  });

  // books lying on the floor
  const piles = new Map<string, number>();
  for (const d of s.drops) {
    const n = piles.get(`${d.cell}`) ?? 0;
    piles.set(`${d.cell}`, n + 1);
    const bx = 4 + d.cell[0] * 32 + 2 + (n % 2) * 19, by = 4 + d.cell[1] * 32 + 20 - Math.floor(n / 2) * 17;
    rect(bx - 1, by - 1, 13, 13, "#000");
    rect(bx, by, 11, 11);
    rect(bx + 1, by + 1, 1, 9, "#000");
    d.mark.forEach((row, j) => [...row].forEach((c, i) => c === "X" && rect(bx + 4 + i, by + 3 + j, 1, 1, "#000")));
  }

  if (s.act) {
    const [dx, dy] = DELTA[s.dir];
    const baseY = s.y + (s.act === "knock" ? 12 : 17);
    const thick = s.act === "kick" ? 3 : 2;
    if (dx) {
      const x = dx < 0 ? s.x - 3 : s.x + 9;
      rect(x, baseY, 10, thick);
      rect(dx < 0 ? x : x + 8, baseY - 1, 2, thick + 2);
    } else {
      const x = s.x + (s.act === "kick" ? 9 : 12);
      const y = dy < 0 ? s.y + (s.act === "kick" ? 8 : 2) : baseY;
      rect(x, y, thick, 8);
      rect(x - 1, dy < 0 ? y : y + 6, thick + 2, 2);
    }
    // impact ticks
    const ix = s.x + 8 + dx * 15, iy = s.y + 10 + dy * 14;
    [[-4, -4], [4, -4], [-4, 4], [4, 4]].forEach(([a, b]) => rect(ix + a, iy + b, 2, 2));
  }
  g.setTransform(1, 0, 0, 1, 0, 0);

  for (const b of s.birds) {
    const art = PIGEON[b.frame];
    const each = (paint: (x: number, y: number, c: string) => void) =>
      art.forEach((row, j) => [...row].forEach((c, i) => c !== "." && paint(b.x + (b.flip ? 8 - i : i), b.y + j, c)));
    each((x, y) => rect(x - 1, y - 1, 3, 3, "#000")); // outline, so it reads over walls
    each((x, y, c) => rect(x, y, 1, 1, c === "O" ? "#fff" : "#000"));
  }
}
