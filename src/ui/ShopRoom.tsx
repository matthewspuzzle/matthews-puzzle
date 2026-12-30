// The shop floor, seen as the maze used to be: walk about with the arrow keys,
// WASD or a swipe, or tap a spot and walk there. Walking into a thing uses it.
import { useEffect, useRef } from "react";
import data from "../game/original.json";
import { STATION_ART, drawCharacter, type Dir } from "../game/render";
import { DEFAULT_LOOK, type Look } from "../game/cosmetics";
import { sfx } from "../game/audio";

export type Station = "library" | "map" | "pigeon" | "ledger" | "typewriter" | "drawer" | "chess" | "abacus" | "postman" | "customer";

const COLS = 8;
const ROWS = 6;
const W = COLS * 32 + 8;
const H = ROWS * 32 + 8;
type Cell = [number, number];

const AT: Record<Station, Cell[]> = {
  library: [[0, 0], [1, 0], [2, 0], [3, 0]],
  map: [[4, 0], [5, 0]],
  pigeon: [[6, 0]],
  ledger: [[7, 0]],
  typewriter: [[0, 2]],
  drawer: [[0, 4]],
  chess: [[7, 2]],
  abacus: [[7, 4]],
  postman: [[5, 2]],
  customer: [[2, 4], [3, 4], [4, 4]],
};
const stationAt = (x: number, y: number) => (Object.keys(AT) as Station[]).find((k) => AT[k].some(([a, b]) => a === x && b === y));
const walkable = (x: number, y: number) => x >= 0 && x < COLS && y >= 1 && y <= 4 && !stationAt(x, y);
const DIRS: [Dir, number, number][] = [["up", 0, -1], ["down", 0, 1], ["left", -1, 0], ["right", 1, 0]];

/** Shortest way to a cell next to `target` (or to `target` itself if it is floor). */
function route(from: Cell, station: Station | undefined, target: Cell): Cell[] | null {
  const goal = (x: number, y: number) =>
    station ? AT[station].some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1) : x === target[0] && y === target[1];
  const seen = new Set([`${from}`]);
  const todo: { at: Cell; path: Cell[] }[] = [{ at: from, path: [] }];
  while (todo.length) {
    const { at, path } = todo.shift()!;
    if (goal(...at)) return path;
    for (const [, dx, dy] of DIRS) {
      const to: Cell = [at[0] + dx, at[1] + dy];
      if (!walkable(...to) || seen.has(`${to}`)) continue;
      seen.add(`${to}`);
      todo.push({ at: to, path: [...path, to] });
    }
  }
  return null;
}
const facing = (from: Cell, to: Cell): Dir => (to[0] > from[0] ? "right" : to[0] < from[0] ? "left" : to[1] > from[1] ? "down" : "up");

type G = CanvasRenderingContext2D;
const px = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const stamp = (g: G, x: number, y: number, rows: string[], light: string, dark = "#05030f") =>
  rows.forEach((r, j) => [...r].forEach((c, i) => c !== "." && px(g, x + i, y + j, 1, 1, c === "O" ? light : dark)));

const SPINES = ["#ff4fd8", "#35f0ff", "#ffe45e", "#8dff6a", "#ff8a3d", "#b18bff"];
const POST_CAP = [".....OOOOOO.....", "....OOOOOOOO....", "...OOOOXXOOOO...", "...OOOXXXXOOO...", "..XXXXXXXXXXXX..", "..OOOOOOOOOOOO.."];

export type RoomState = {
  customers: { look: Look; grey: boolean }[];
  unread: boolean;
  night: number;
  look: Look;
};

function paint(g: G, r: RoomState, me: { x: number; y: number; dir: Dir; frame: number }, time: number) {
  const cell = (x: number, y: number) => ({ x: 4 + x * 32, y: 4 + y * 32 });
  px(g, 0, 0, W, H, "#120a2e");
  // floor tiles
  for (let i = 0; i < COLS; i++)
    for (let j = 1; j < ROWS; j++) {
      const { x, y } = cell(i, j);
      px(g, x, y, 32, 32, (i + j) % 2 ? "#170d38" : "#1b1041");
      px(g, x, y, 1, 1, "#4b35a0");
    }
  // the back wall
  px(g, 0, 0, W, 34, "#24144f");
  px(g, 0, 34, W, 2, "#35f0ff");
  // library shelves
  for (let i = 0; i < 4; i++) {
    const { x } = cell(i, 0);
    px(g, x + 1, 3, 30, 31, "#05030f");
    for (let row = 0; row < 3; row++) {
      let a = x + 3;
      for (let n = 0; a < x + 28; n++) {
        const w = 2 + ((i * 7 + row * 3 + n) % 3);
        const h = 6 + ((i + row + n * 5) % 3);
        px(g, a, 5 + row * 10 + 8 - h, Math.min(w, x + 29 - a), h, SPINES[(i * 5 + row * 2 + n) % SPINES.length]);
        a += w + 1;
      }
      px(g, x + 1, 13 + row * 10, 30, 2, "#7a4a8f");
    }
  }
  // the city map in its frame
  {
    const x = cell(4, 0).x + 4;
    px(g, x, 4, 56, 28, "#ffe45e");
    px(g, x + 2, 6, 52, 24, "#05030f");
    for (let a = 8; a < 50; a += 10) px(g, x + a, 6, 1, 24, "#35f0ff");
    for (let b = 11; b < 28; b += 7) px(g, x + 2, b, 52, 1, "#35f0ff");
    px(g, x + 48, 6, 4, 24, "#2a5cff");
    for (const [a, b, c] of [[12, 9, "#ff4fd8"], [22, 16, "#8dff6a"], [33, 23, "#ffe45e"], [40, 9, "#ff8a3d"]] as const) px(g, x + a, b, 3, 3, c);
  }
  // pigeon perch
  {
    const x = cell(6, 0).x;
    px(g, x + 4, 25, 24, 2, "#ff8a3d");
    const bird = (data.bird as string[][])[Math.floor(time / 600) % 2];
    stamp(g, x + 11, 25 - bird.length, bird, "#e9f6ff");
    if (r.unread && Math.floor(time / 400) % 2) px(g, x + 24, 6, 4, 4, "#ff4fd8");
  }
  // ledger and standings chalkboard
  {
    const x = cell(7, 0).x;
    px(g, x + 3, 5, 26, 26, "#8dff6a");
    px(g, x + 5, 7, 22, 22, "#0c2a22");
    [[18, "#e9f6ff"], [12, "#ffe45e"], [15, "#35f0ff"], [8, "#ff4fd8"]].forEach(([w, c], i) => px(g, x + 7, 10 + i * 5, w as number, 2, c as string));
  }
  const table = (x: number, y: number) => {
    px(g, x + 2, y + 20, 28, 4, "#7a4a8f");
    px(g, x + 4, y + 24, 2, 7, "#7a4a8f");
    px(g, x + 26, y + 24, 2, 7, "#7a4a8f");
  };
  // typewriter and drawing desk
  for (const [k, art, c] of [["typewriter", STATION_ART.typewriter, "#35f0ff"], ["drawer", STATION_ART.drawer, "#ffe45e"]] as const) {
    const { x, y } = cell(...AT[k][0]);
    table(x, y);
    stamp(g, x + 7, y + 9, art, c);
  }
  // chess table
  {
    const { x, y } = cell(...AT.chess[0]);
    table(x, y);
    for (let a = 0; a < 8; a++) for (let b = 0; b < 4; b++) px(g, x + 8 + a * 2, y + 12 + b * 2, 2, 2, (a + b) % 2 ? "#05030f" : "#e9f6ff");
    px(g, x + 9, y + 7, 3, 7, "#ff4fd8");
    px(g, x + 20, y + 9, 3, 5, "#35f0ff");
  }
  // abacus on its table
  {
    const { x, y } = cell(...AT.abacus[0]);
    table(x, y);
    px(g, x + 5, y + 6, 22, 14, "#ff8a3d");
    px(g, x + 7, y + 8, 18, 10, "#05030f");
    for (let a = 0; a < 6; a++) {
      px(g, x + 8 + a * 3, y + 8, 1, 10, "#7a4a8f");
      px(g, x + 7 + a * 3, y + 9 + (a % 3), 3, 2, SPINES[a]);
      px(g, x + 7 + a * 3, y + 15 - (a % 2), 3, 2, SPINES[a]);
    }
  }
  // the POSTman at his post
  {
    const { x, y } = cell(...AT.postman[0]);
    const bob = Math.floor(time / 700) % 2;
    drawCharacter(g, x + 8, y + 4, "down", 0, bob, DEFAULT_LOOK);
    stamp(g, x + 8, y + 3 + bob, POST_CAP, "#35f0ff");
  }
  const me_ = () => drawCharacter(g, me.x, me.y, me.dir, me.frame, 0, r.look);
  const counterTop = cell(2, 4);
  if (me.y < counterTop.y - 8) me_();
  // the counter
  px(g, counterTop.x, counterTop.y + 10, 96, 6, "#ff4fd8");
  px(g, counterTop.x, counterTop.y + 16, 96, 16, "#3a1c6b");
  for (let a = 8; a < 96; a += 16) px(g, counterTop.x + a, counterTop.y + 19, 8, 10, "#24144f");
  if (me.y >= counterTop.y - 8) me_();
  // the queue, on their side of the counter
  r.customers.slice(0, 5).forEach((c, i) => {
    const { x, y } = cell(3 + i, 5);
    const bob = Math.floor(time / 600 + i) % 2;
    drawCharacter(g, x + (i ? 4 : 8), y + 6, i ? "left" : "up", 0, bob, c.look);
    if (c.grey) for (let a = x + 2; a < x + 30; a++) for (let b = y + 18; b < y + 29; b++) if ((a + b) % 2) px(g, a, b, 1, 1, "#777a8c");
    if (!i && Math.floor(time / 400) % 2) {
      px(g, x + 24, y + 2, 2, 6, "#ffe45e");
      px(g, x + 24, y + 10, 2, 2, "#ffe45e");
    }
  });
  // street door and the hour of the day in its window
  const d = cell(0, 5);
  px(g, d.x + 6, d.y + 4, 24, 28, "#7a4a8f");
  px(g, d.x + 8, d.y + 6, 20, 14, r.night > 0.75 ? "#2a1a5e" : r.night > 0.5 ? "#ff8a3d" : "#35f0ff");
  px(g, d.x + 24, d.y + 23, 2, 3, "#ffe45e");
}

type Props = { state: RoomState; speed: number; frozen: boolean; goTo: { station: Station; at: number } | null; onUse: (s: Station) => void; label: string };

export default function ShopRoom(props: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;
  const walk = useRef({ cell: [3, 2] as Cell, x: 4 + 3 * 32 + 8, y: 4 + 2 * 32 + 6, dir: "down" as Dir, path: [] as Cell[], then: null as Station | null, walked: 0 });

  const go = (station: Station | undefined, target: Cell) => {
    const w = walk.current;
    const path = route(w.cell, station, target);
    if (!path) return;
    w.path = path;
    w.then = station ?? null;
  };
  const step = (dir: Dir) => {
    const w = walk.current;
    if (live.current.frozen || w.path.length) return;
    w.dir = dir;
    const [, dx, dy] = DIRS.find((d) => d[0] === dir)!;
    const to: Cell = [w.cell[0] + dx, w.cell[1] + dy];
    if (walkable(...to)) {
      w.path = [to];
      w.then = null;
      sfx.step();
    } else {
      const s = stationAt(...to);
      if (s) live.current.onUse(s);
      else sfx.bump();
    }
  };

  useEffect(() => {
    if (props.goTo) go(props.goTo.station, AT[props.goTo.station][0]);
  }, [props.goTo]);

  useEffect(() => {
    const keys: Record<string, Dir> = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", w: "up", s: "down", a: "left", d: "right" };
    const onKey = (e: KeyboardEvent) => {
      const dir = keys[e.key.toLowerCase()];
      if (!dir || e.ctrlKey || e.metaKey || e.altKey || live.current.frozen || (e.target as Element).matches?.("input, textarea, .ab-rod, .px-slider")) return;
      e.preventDefault();
      step(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const w = walk.current;
      let left = Math.min(64, now - last) * [0.07, 0.11, 0.18][live.current.speed - 1];
      last = now;
      while (w.path.length && left > 0) {
        const [cx, cy] = w.path[0];
        const tx = 4 + cx * 32 + 8, ty = 4 + cy * 32 + 6;
        const dist = Math.abs(tx - w.x) + Math.abs(ty - w.y);
        const move = Math.min(dist, left);
        if (dist) w.dir = facing([w.x, w.y], [tx, ty]);
        w.x += Math.sign(tx - w.x) * Math.min(Math.abs(tx - w.x), move);
        w.y += Math.sign(ty - w.y) * Math.min(Math.abs(ty - w.y), move);
        w.walked += move;
        left -= move;
        if (w.x === tx && w.y === ty) {
          w.cell = w.path.shift()!;
          if (!w.path.length && w.then) {
            const s = w.then;
            w.then = null;
            const near = AT[s].find(([a, b]) => Math.abs(a - w.cell[0]) + Math.abs(b - w.cell[1]) === 1)!;
            w.dir = facing(w.cell, near);
            live.current.onUse(s);
          }
        }
      }
      // already standing beside what was asked for
      if (!w.path.length && w.then) {
        const s = w.then;
        w.then = null;
        live.current.onUse(s);
      }
      const g = canvas.current?.getContext("2d");
      if (!g) return;
      paint(g, live.current.state, { x: Math.round(w.x), y: Math.round(w.y), dir: w.dir, frame: w.path.length ? [1, 0, 2, 0][Math.floor(w.walked / 8) % 4] : 0 }, now);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // whole device pixels per art pixel, as large as the floor space allows
  useEffect(() => {
    const el = box.current!;
    const fit = () => {
      const c = canvas.current!;
      const dpr = window.devicePixelRatio || 1;
      const k = Math.max(1, Math.floor(Math.min((el.clientWidth * dpr) / W, (el.clientHeight * dpr) / H))) / dpr;
      c.style.width = `${W * k}px`;
      c.style.height = `${H * k}px`;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);

  const swipe = useRef<{ x: number; y: number } | null>(null);
  return (
    <div className="mapview shop-floor" ref={box}>
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="pixelated"
        role="img"
        aria-label={props.label}
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const from = swipe.current;
          swipe.current = null;
          if (!from || live.current.frozen) return;
          const dx = e.clientX - from.x, dy = e.clientY - from.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) return step(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down");
          const r = e.currentTarget.getBoundingClientRect();
          const cx = Math.floor((((e.clientX - r.left) / r.width) * W - 4) / 32);
          const cy = Math.floor((((e.clientY - r.top) / r.height) * H - 4) / 32);
          // whoever is queueing is served from your side of the counter
          const station = cy === 5 && cx >= 2 ? "customer" : stationAt(cx, cy);
          if (station) go(station, [cx, cy]);
          else if (walkable(cx, cy)) go(undefined, [cx, cy]);
          sfx.click();
        }}
      />
    </div>
  );
}
