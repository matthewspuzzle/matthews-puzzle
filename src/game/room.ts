// The shop's floor plan, in art pixels. You roam it freely: feet may stand
// anywhere on the floors and stairs that furniture does not.
export const W = 360;
export const H = 270;
export type Pt = { x: number; y: number };
export type Rect = [x0: number, y0: number, x1: number, y1: number];

export type Station = "library" | "map" | "pigeon" | "ledger" | "typewriter" | "drawer" | "chess" | "abacus" | "postman" | "customer" | "jimmy" | "lang" | "khalid";

const FLOORS: Rect[] = [
  [8, 44, 352, 62], // upstairs
  [322, 56, 346, 132], // stairs
  [8, 128, 352, 264], // the shop floor
];
const SOLID: Rect[] = [
  [42, 40, 96, 52], [8, 40, 30, 50],
  [64, 156, 100, 174], [122, 156, 158, 174], [182, 156, 216, 174], [240, 156, 274, 174], [290, 138, 312, 154],
  [8, 202, 54, 218], [306, 202, 352, 218], [62, 215, 108, 231], [118, 224, 242, 238], [8, 128, 24, 142],
];

export const PLACE: Record<Exclude<Station, "jimmy" | "lang" | "khalid">, { hit: Rect; spot: Pt }> = {
  library: { hit: [4, 74, 190, 124], spot: { x: 96, y: 132 } },
  map: { hit: [194, 76, 258, 122], spot: { x: 226, y: 132 } },
  pigeon: { hit: [262, 74, 304, 122], spot: { x: 282, y: 132 } },
  ledger: { hit: [288, 122, 314, 154], spot: { x: 301, y: 164 } },
  typewriter: { hit: [62, 138, 102, 176], spot: { x: 82, y: 186 } },
  drawer: { hit: [120, 138, 160, 176], spot: { x: 140, y: 186 } },
  abacus: { hit: [180, 138, 218, 176], spot: { x: 199, y: 186 } },
  chess: { hit: [238, 138, 276, 176], spot: { x: 257, y: 186 } },
  postman: { hit: [34, 4, 118, 56], spot: { x: 112, y: 54 } },
  customer: { hit: [116, 214, 244, 264], spot: { x: 180, y: 217 } },
};

export const QUEUE: Pt[] = [{ x: 178, y: 254 }, { x: 150, y: 256 }, { x: 208, y: 256 }, { x: 124, y: 258 }, { x: 234, y: 258 }, { x: 98, y: 260 }];
export const DOOR: Pt = { x: 34, y: 262 };
export const BENCH: Pt = { x: 290, y: 258 };
export const POSTMAN_AT: Pt = { x: 68, y: 46 };

const inside = (r: Rect, x: number, y: number) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
export const walkable = (x: number, y: number) => FLOORS.some((r) => inside(r, x, y)) && !SOLID.some((r) => inside([r[0] - 5, r[1] - 1, r[2] + 5, r[3] + 1], x, y));
export const hitStation = (x: number, y: number) => (Object.keys(PLACE) as (keyof typeof PLACE)[]).find((k) => inside(PLACE[k].hit, x, y)) ?? null;

const C = 4;
const COLS = W / C;
const ROWS = Math.ceil(H / C);
const open = (i: number) => walkable((i % COLS) * C + 2, Math.floor(i / COLS) * C + 2);

/** Waypoints from here to as near the target as the floor allows. */
export function route(from: Pt, to: Pt): Pt[] {
  const cell = (p: Pt) => Math.max(0, Math.min(ROWS - 1, Math.floor(p.y / C))) * COLS + Math.max(0, Math.min(COLS - 1, Math.floor(p.x / C)));
  const start = cell(from);
  const goal = cell(to);
  const prev = new Int32Array(COLS * ROWS).fill(-1);
  prev[start] = start;
  const todo = [start];
  let best = start;
  let near = Infinity;
  for (let n = 0; n < todo.length; n++) {
    const at = todo[n];
    const cx = at % COLS, cy = Math.floor(at / COLS);
    const d = Math.hypot(cx * C + 2 - to.x, cy * C + 2 - to.y);
    if (d < near) { near = d; best = at; }
    if (at === goal) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = cx + dx, y = cy + dy, next = y * COLS + x;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || prev[next] >= 0 || !open(next)) continue;
      // no squeezing past a corner
      if (dx && dy && (!open(cy * COLS + x) || !open(y * COLS + cx))) continue;
      prev[next] = at;
      todo.push(next);
    }
  }
  const path: Pt[] = [];
  for (let at = best; at !== start; at = prev[at]) path.unshift({ x: (at % COLS) * C + 2, y: Math.floor(at / COLS) * C + 2 });
  if (walkable(to.x, to.y) && best === goal) path.push(to);
  // drop the points that lie on a straight run
  return path.filter((p, i) => i === path.length - 1 || i === 0 || (p.x - path[i - 1].x) * (path[i + 1].y - p.y) !== (p.y - path[i - 1].y) * (path[i + 1].x - p.x));
}
