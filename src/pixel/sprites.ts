// The game's own figures, enlarged at font-pixel resolution.
import data from "../game/original.json";
import { drawCharacter, type Dir } from "../game/render";
import type { Look } from "../game/cosmetics";
import { enlarge, fromCanvas, fromRows, rgb, shade, toCanvas } from "./epx";

const cache = new Map<string, HTMLCanvasElement>();
function memo(key: string, make: () => HTMLCanvasElement) {
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 300) cache.clear();
    cache.set(key, (c = make()));
  }
  return c;
}

/** 24×30 figure (feet and hat room included), n times the size. */
export function character(look: Look, dir: Dir, frame: number, bob: number, n: number) {
  return memo(`c${JSON.stringify(look)}${dir}${frame}${bob}${n}`, () => {
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 30;
    drawCharacter(c.getContext("2d", { willReadFrequently: true })!, 4, 8, dir, frame, bob, look);
    if (n === 1) return c;
    return toCanvas(shade(enlarge(fromCanvas(c), n), rgb(0xffffff), rgb(0x000000), 1));
  });
}

/** The pigeon as white ink with a black rim, facing left unless flipped. */
export function pigeon(frame: number, n: number, flip = false, ink = 0xffffff) {
  return memo(`p${frame}${n}${flip}${ink}`, () => {
    const rows = (data.bird as string[][])[frame];
    const wide = Math.max(...rows.map((r) => r.length));
    const g = fromRows(rows.map((r) => r.padEnd(wide, ".")));
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      g.d[y * wide + (flip ? wide - 1 - x : x)] = ch === "O" ? rgb(ink) : ch === "X" ? rgb(0x000000) : 0;
    }));
    return toCanvas(n === 1 ? g : shade(enlarge(g, n), rgb(ink), rgb(0x000000), 1));
  });
}
