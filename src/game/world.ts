// 104 x 104 logical pixels, shown at whole-number scales only. Pure black and white.
export type Dir = "up" | "down" | "left" | "right";
export type Cell = [number, number];

export const SIZE = 104;
export const START: Cell = [0, 2];
export const DOOR_CELL: Cell = [2, 1];
export const EXIT: Cell = [2, 0];

export const DELTA: Record<Dir, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const LINKS = ["0,2-0,1", "0,1-0,0", "0,0-1,0", "1,0-1,1", "1,1-2,1", "0,2-1,2", "1,2-2,2"];
export const linked = (a: Cell, b: Cell) =>
  LINKS.includes(`${a}-${b}`) || LINKS.includes(`${b}-${a}`);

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
  blink: boolean;
  act: "knock" | "kick" | null;
  open: boolean;
  shake: number;
}

export function drawWorld(g: CanvasRenderingContext2D, s: Scene) {
  const rect = (x: number, y: number, w: number, h: number, c = "#fff") => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  g.setTransform(1, 0, 0, 1, 0, 0);
  rect(0, 0, SIZE, SIZE, "#000");
  g.setTransform(1, 0, 0, 1, s.shake, 0);

  // floor tiles
  for (let cx = 0; cx < 3; cx++)
    for (let cy = 0; cy < 3; cy++) {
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
  for (let cx = 0; cx < 3; cx++)
    for (let cy = 0; cy < 3; cy++) {
      if (cx < 2 && !linked([cx, cy], [cx + 1, cy])) brick(34 + cx * 32, 2 + cy * 32, 4, 36);
      if (cy < 2 && !linked([cx, cy], [cx, cy + 1])) brick(2 + cx * 32, 34 + cy * 32, 36, 4);
    }
  brick(0, 0, 104, 4);
  brick(0, 100, 104, 4);
  brick(0, 4, 4, 96);
  brick(100, 4, 4, 96);

  // the door, between the middle-right cell and the top-right cell
  rect(68, 34, 32, 4, "#000");
  brick(68, 34, 8, 4);
  brick(92, 34, 8, 4);
  if (s.open) {
    rect(75, 22, 2, 16);
    rect(91, 22, 2, 16);
    rect(75, 22, 18, 2);
    rect(78, 25, 2, 13); // door swung inwards
  } else {
    rect(75, 22, 18, 17);
    rect(77, 24, 14, 15, "#000");
    rect(81, 24, 1, 15);
    rect(86, 24, 1, 15);
    rect(89, 34, 2, 2);
    // a sheet of paper is pinned to it, too small to read from here
    rect(79, 26, 10, 8);
    rect(81, 28, 6, 1, "#000");
    rect(81, 30, 4, 1, "#000");
    rect(83, 25, 2, 2, "#000");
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
}
