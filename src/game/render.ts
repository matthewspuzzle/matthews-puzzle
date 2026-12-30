import data from "./original.json";
import { DEFAULT_LOOK, wearOf, type Look, type Slot, type Wear } from "./cosmetics";
import { passage, same, type Cell, type Level } from "./levels";

export type Dir = "up" | "down" | "left" | "right";
export const DELTA: Record<Dir, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const mapSize = (lv: Level) => ({ w: lv.w * 32 + 8, h: lv.h * 32 + 8 });

type G = CanvasRenderingContext2D;
const px = (g: G, x: number, y: number, w: number, h: number, c = "#fff") => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

function stamp(g: G, x: number, y: number, rows: string[], flip = false, width = 16) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch !== ".") px(g, x + (flip ? width - 1 - i : i), y + j, 1, 1, ch === "O" ? "#fff" : "#000");
    }
  });
}

const head = data.head as Record<string, string[]>;
const torso = data.torso as { front: string[]; side: string[][] };
const legs = data.legs as string[][];
const sideLegs = data.sideLegs as string[][];

export function drawCharacter(g: G, x: number, y: number, dir: Dir, frame: number, bob: number, look: Look) {
  const side = dir === "left" || dir === "right";
  const flip = dir === "right";
  const view = side ? "left" : dir;
  const worn = (["cape", "face", "scarf", "hat"] as Slot[])
    .map((s) => wearOf(s, look[s]))
    .filter((w): w is Wear => !!w);
  const layer = (w: Wear) => stamp(g, x, y + w[view].y + bob, w[view].rows, flip);
  const behind = worn.filter((w) => w.behind && view !== "up");
  behind.forEach(layer);
  const body = side
    ? [...head.left, ...torso.side[frame ? 1 : 0], ...sideLegs[frame]]
    : [...head[dir], ...torso.front, ...legs[frame]];
  body.forEach((row, j) => stamp(g, x, y + j + (j < 16 ? bob : 0), [row], flip));
  worn.filter((w) => !behind.includes(w)).forEach(layer);
}

export const STATION_ART = {
  typewriter: [
    ".....OOOOOOOO.....",
    ".....OOOOOOOO.....",
    ".....OOXXXXOO.....",
    ".....OOOOOOOO.....",
    ".....OOXXXOOO.....",
    "..OOOOOOOOOOOOOO..",
    "..OXXXXXXXXXXXXO..",
    ".OOOOOOOOOOOOOOOO.",
    ".OXOXOXOXOXOXOXXO.",
    ".OOXOXOXOXOXOXOOO.",
    ".OXXXOOOOOOOOXXXO.",
    ".OOOOOOOOOOOOOOOO.",
  ],
  // an easel holding a little landscape
  drawer: [
    "........OO........",
    "..OOOOOOOOOOOOOO..",
    "..OXXXXXXXXXXXXO..",
    "..OXXXXXXXXOOXXO..",
    "..OXXXOXXXXOOXXO..",
    "..OXXOOOXXXXXXXO..",
    "..OXOOOOOXXOXXXO..",
    "..OOOOOOOOOOOOOO..",
    ".OOOOOOOOOOOOOOOO.",
    "....OO..OO..OO....",
    "...OO...OO...OO...",
    "..OO....OO....OO..",
  ],
};

/** The Postman's peaked cap, drawn over the ordinary figure. */
const POST_CAP = [
  ".....OOOOOO.....",
  "....OOOOOOOO....",
  "...OOOOXXOOOO...",
  "...OOOXXXXOOO...",
  "..XXXXXXXXXXXX..",
  "..OOOOOOOOOOOO..",
];
/** An envelope held in front of him. */
const ENVELOPE = [
  "XXXXXXXXXX",
  "XXOOOOOOXX",
  "XOXOOOOXOX",
  "XOOXXXXOOX",
  "XOOOOOOOOX",
  "XXXXXXXXXX",
];

export type Drop = { cell: Cell; mark: string[] };
export type Bird = { x: number; y: number; frame: number; flip: boolean };
export type Scene = {
  level: Level;
  x: number;
  y: number;
  dir: Dir;
  frame: number;
  bob: number;
  look: Look;
  act: "knock" | "kick" | null;
  open: boolean;
  shake: number;
  drops: Drop[];
  birds: Bird[];
  time: number;
};

export const DROP_MARKS: Record<string, string[]> = {
  add: ["..X..", "..X..", "XXXXX", "..X..", "..X.."],
  sub: [".....", ".....", "XXXXX", ".....", "....."],
  mul: ["X...X", ".X.X.", "..X..", ".X.X.", "X...X"],
  div: ["..X..", ".....", "XXXXX", ".....", "..X.."],
  units: [".X...", "XXXXX", ".....", "XXXXX", "...X."],
  bases: ["XX..X", "X..XX", "XX..X", ".....", "XXXXX"],
  formats: ["XXXXX", ".....", "X.X.X", ".X.X.", "X.X.X"],
  wiki: [".XXX.", "X.X.X", "XXXXX", "X.X.X", ".XXX."],
  typed: ["XXXX.", ".....", "XXXXX", ".....", "XXX.."],
  drawn: [".XXX.", "X...X", "X.X.X", "X...X", ".XXX."],
};

export function drawScene(g: G, s: Scene) {
  const lv = s.level;
  const { w: W, h: H } = mapSize(lv);
  g.setTransform(1, 0, 0, 1, 0, 0);
  px(g, 0, 0, W, H, "#000");
  g.setTransform(1, 0, 0, 1, s.shake, 0);

  for (let i = 0; i < lv.w; i++)
    for (let j = 0; j < lv.h; j++) {
      const x = 4 + i * 32;
      const y = 4 + j * 32;
      px(g, x + 5, y + 6, 1, 1);
      px(g, x + 24, y + 11, 2, 1);
      px(g, x + 11, y + 25, 1, 1);
      px(g, x + 27, y + 27, 1, 1);
    }

  const bricks = (x: number, y: number, w: number, h: number) => {
    for (let a = x; a < x + w; a++)
      for (let b = y; b < y + h; b++)
        if (!(b % 4 === 3 || (a + (Math.floor(b / 4) % 2) * 4) % 8 === 0)) px(g, a, b, 1, 1);
  };
  for (let i = 0; i < lv.w; i++)
    for (let j = 0; j < lv.h; j++) {
      const doorEdge = same([i, j], lv.exit);
      if (i < lv.w - 1 && !passage(lv, [i, j], [i + 1, j])) bricks(34 + i * 32, 2 + j * 32, 4, 36);
      if (j < lv.h - 1 && !doorEdge && !passage(lv, [i, j], [i, j + 1])) bricks(2 + i * 32, 34 + j * 32, 36, 4);
    }
  bricks(0, 0, W, 4);
  bricks(0, H - 4, W, 4);
  bricks(0, 4, 4, H - 8);
  bricks(W - 4, 4, 4, H - 8);

  // the Postman's room: a tiled floor with a stitched border
  {
    const x = 4 + lv.room[0] * 32;
    const y = 4 + lv.room[1] * 32;
    for (let a = 4; a < 60; a += 4) {
      px(g, x + a, y + 3, 2, 1);
      px(g, x + a, y + 60, 2, 1);
      px(g, x + 3, y + a, 1, 2);
      px(g, x + 60, y + a, 1, 2);
    }
    for (let a = 8; a < 60; a += 8) for (let b = 8; b < 60; b += 8) px(g, x + a, y + b, 1, 1);
  }

  // notes pinned to walls
  for (const n of lv.notes) {
    if (n.side === "right") {
      const rx = 4 + n.cell[0] * 32 + 24;
      const ry = 4 + n.cell[1] * 32 + 9;
      px(g, rx - 1, ry - 1, 12, 14, "#000");
      px(g, rx, ry, 10, 12);
      px(g, rx + 4, ry, 2, 2, "#000");
      px(g, rx + 2, ry + 4, 6, 1, "#000");
      px(g, rx + 2, ry + 6, 6, 1, "#000");
      px(g, rx + 2, ry + 8, 4, 1, "#000");
      continue;
    }
    const x = 4 + n.cell[0] * 32 + 10;
    const y = 4 + n.cell[1] * 32 - 3;
    px(g, x - 1, y - 1, 14, 12, "#000");
    px(g, x, y, 12, 10);
    px(g, x + 5, y, 2, 2, "#000");
    px(g, x + 2, y + 4, 8, 1, "#000");
    px(g, x + 2, y + 6, 6, 1, "#000");
  }

  // furniture
  for (const [cell, art] of [[lv.typewriter, STATION_ART.typewriter], [lv.drawer, STATION_ART.drawer]] as const) {
    const x = 4 + cell[0] * 32 + 7;
    const y = 4 + cell[1] * 32 + 12;
    stamp(g, x, y, art, false, 18);
    if (Math.floor(s.time / 500) % 2) {
      px(g, x + 8, y - 6, 2, 3);
      px(g, x + 8, y - 2, 2, 1);
    }
  }

  // the Postman, standing at his post
  {
    const x = 4 + lv.postman[0] * 32 + 8;
    const y = 4 + lv.postman[1] * 32 + 9;
    const bob = Math.floor(s.time / 700) % 2;
    drawCharacter(g, x, y, "down", 0, bob, DEFAULT_LOOK);
    stamp(g, x, y - 1 + bob, POST_CAP);
    stamp(g, x + 3, y + 12 + bob, ENVELOPE, false, 10);
  }

  // the door
  const dx = 4 + lv.door[0] * 32;
  const dy = 4 + lv.door[1] * 32 - 2;
  px(g, dx, dy, 32, 4, "#000");
  bricks(dx, dy, 8, 4);
  bricks(dx + 24, dy, 8, 4);
  const top = dy - 12;
  if (s.open) {
    px(g, dx + 7, top, 2, 16);
    px(g, dx + 23, top, 2, 16);
    px(g, dx + 7, top, 18, 2);
    px(g, dx + 10, top + 3, 2, 13);
  } else {
    px(g, dx + 7, top, 18, 17);
    px(g, dx + 9, top + 2, 14, 15, "#000");
    px(g, dx + 13, top + 2, 1, 15);
    px(g, dx + 18, top + 2, 1, 15);
    px(g, dx + 21, top + 12, 2, 2);
    px(g, dx + 11, top + 4, 10, 8);
    px(g, dx + 13, top + 6, 6, 1, "#000");
    px(g, dx + 13, top + 8, 4, 1, "#000");
    px(g, dx + 15, top + 3, 2, 2, "#000");
  }

  // dropped things
  const stacked = new Map<string, number>();
  for (const d of s.drops) {
    const n = stacked.get(`${d.cell}`) ?? 0;
    stacked.set(`${d.cell}`, n + 1);
    const x = 4 + d.cell[0] * 32 + 2 + (n % 2) * 17;
    const y = 4 + d.cell[1] * 32 + 20 - (Math.floor(n / 2) % 2) * 15;
    px(g, x - 1, y - 1, 13, 13, "#000");
    px(g, x, y, 11, 11);
    px(g, x + 1, y + 1, 1, 9, "#000");
    d.mark.forEach((row, j) => [...row].forEach((c, i) => c === "X" && px(g, x + 4 + i, y + 3 + j, 1, 1, "#000")));
  }

  drawCharacter(g, s.x, s.y, s.dir, s.frame, s.bob, s.look);

  if (s.act) {
    const [ax, ay] = DELTA[s.dir];
    const y = s.y + (s.act === "knock" ? 12 : 17);
    const t = s.act === "kick" ? 3 : 2;
    if (ax) {
      const x = ax < 0 ? s.x - 3 : s.x + 9;
      px(g, x, y, 10, t);
      px(g, ax < 0 ? x : x + 8, y - 1, 2, t + 2);
    } else {
      const x = s.x + (s.act === "kick" ? 9 : 12);
      const yy = ay < 0 ? s.y + (s.act === "kick" ? 8 : 2) : y;
      px(g, x, yy, t, 8);
      px(g, x - 1, ay < 0 ? yy : yy + 6, t + 2, 2);
    }
    const cx = s.x + 8 + ax * 15;
    const cy = s.y + 10 + ay * 14;
    for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) px(g, cx + a, cy + b, 2, 2);
  }

  g.setTransform(1, 0, 0, 1, 0, 0);
  const birds = data.bird as string[][];
  for (const b of s.birds) {
    const art = birds[b.frame];
    const each = (f: (x: number, y: number, c: string) => void) =>
      art.forEach((row, j) => [...row].forEach((c, i) => c !== "." && f(b.x + (b.flip ? 8 - i : i), b.y + j, c)));
    each((x, y) => px(g, x - 1, y - 1, 3, 3, "#000"));
    each((x, y, c) => px(g, x, y, 1, 1, c === "O" ? "#fff" : "#000"));
  }
}
