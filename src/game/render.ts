import data from "./original.json";
import { wearOf, type Look, type Slot, type Wear } from "./cosmetics";

export type Dir = "up" | "down" | "left" | "right";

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

