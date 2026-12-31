// The shop floor: roam freely with the arrow keys or WASD, or tap a spot and
// walk there. Walking into a thing, or tapping someone, uses it. The lenders,
// the customers and the POSTman go about their own business meanwhile.
import { useEffect, useRef } from "react";
import type { Look } from "../game/cosmetics";
import type { Dir } from "../game/render";
import { sfx } from "../game/audio";
import { BENCH, DOOR, H, PLACE, POSTMAN_AT, QUEUE, W, hitStation, route, walkable, type Pt, type Station } from "../game/room";
import type { Task } from "../game/people";
import { GREY, JIMMY, KHALID, LANG, PLAYER, POSTMAN, bodyFrom, person, type Body, type G, type Pose } from "../pixel/folk";
import { PROPS, heldBook, lights, px, room, surround } from "../pixel/room";

const LENDERS = ["jimmy", "lang", "khalid"] as const;
type Lender = (typeof LENDERS)[number];
const BODIES: Record<Lender, Body> = { jimmy: JIMMY, lang: LANG, khalid: KHALID };
// people with no question yet, browsing: they keep the floor and the balcony busy
const BROWSE: Pt[][] = [
  [{ x: 24, y: 133 }, { x: 120, y: 132 }, { x: 180, y: 134 }, { x: 60, y: 190 }],
  [{ x: 340, y: 190 }, { x: 300, y: 196 }, { x: 250, y: 132 }, { x: 200, y: 196 }],
  [{ x: 160, y: 56 }, { x: 300, y: 56 }, { x: 214, y: 56 }, { x: 334, y: 108 }],
  [{ x: 20, y: 236 }, { x: 66, y: 242 }, { x: 40, y: 150 }, { x: 140, y: 194 }],
  [{ x: 344, y: 250 }, { x: 336, y: 232 }, { x: 262, y: 250 }, { x: 320, y: 190 }],
];

export type { Station };
export type RoomState = {
  customers: { id: number; look: Look; grey: boolean; paper: boolean }[];
  staff: Record<"jimmy" | "lang" | "khalid", { task: Task; job: boolean; mood: number; book: string | null }>;
  reader: { id: number; look: Look } | null;
  unread: boolean;
  night: number;
  look: Look;
  pigeons: number;
  emergency: { kind: "fire" | "raid" | "legal"; grow: number } | null;
  ringing: "jimmy" | "lang" | "khalid" | "store" | null;
  names: Record<"jimmy" | "lang" | "khalid", string>;
};

type Walker = { x: number; y: number; dir: Dir; path: Pt[]; walked: number; task?: string; idle: number };
const walker = (x: number, y: number): Walker => ({ x, y, dir: "down", path: [], walked: 0, idle: 0 });

const SPOTS: Record<Lender, Record<Exclude<Task, "stroll">, [number, number, Dir]>> = {
  jimmy: { desk: [30, 199, "down"], phone: [30, 199, "down"], read: [44, 140, "down"], map: [212, 134, "up"], pigeon: [272, 134, "up"], counter: [152, 218, "down"], tidy: [72, 132, "up"], odd: [120, 132, "up"] },
  lang: { desk: [330, 199, "down"], phone: [330, 199, "down"], read: [168, 140, "down"], map: [242, 134, "up"], pigeon: [292, 134, "up"], counter: [204, 218, "down"], tidy: [150, 132, "up"], odd: [14, 232, "left"] },
  khalid: { desk: [85, 212, "down"], phone: [85, 212, "down"], read: [104, 140, "down"], map: [198, 134, "up"], pigeon: [258, 134, "up"], counter: [128, 218, "down"], tidy: [34, 132, "up"], odd: [85, 212, "down"] },
};
const COVERS: Record<string, string> = { add: "#6e2a26", sub: "#254b3c", mul: "#22385a", div: "#8a6a3c", units: "#4b3553", bases: "#31535c", formats: "#933f2a", wiki: "#5a3820" };

function advance(w: Walker, dt: number, speed: number) {
  let left = dt * speed;
  while (w.path.length && left > 0) {
    const t = w.path[0];
    const dx = t.x - w.x, dy = t.y - w.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.01) w.dir = Math.abs(dx) > Math.abs(dy) * 1.1 ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    const move = Math.min(d, left);
    if (d <= left) {
      w.x = t.x;
      w.y = t.y;
      w.path.shift();
    } else {
      w.x += (dx / d) * move;
      w.y += (dy / d) * move;
    }
    w.walked += move;
    left -= Math.max(move, 0.01);
  }
}
const stride = (w: Walker) => (w.path.length ? [1, 0, 3, 0][Math.floor(w.walked / 6) % 4] : 0);

function draw(g: G, w: Walker, body: Body, time: number, look?: Look, pose?: Partial<Pose>) {
  const x = Math.round(w.x), y = Math.round(w.y);
  px(g, x - 6, y - 1, 12, 3, "#00000045");
  person(g, x - 8, y - 22, body, { dir: w.dir, frame: stride(w), bob: !w.path.length && Math.floor((time + x * 9) / 700) % 2 ? 1 : 0, ...pose }, look);
}

type Props = { state: RoomState; speed: number; frozen: boolean; goTo: { station: Station; at: number } | null; onUse: (s: Station) => void; label: string };

export default function ShopRoom(props: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // the rest of the building, behind the floor you can walk on
  const around = useRef<HTMLCanvasElement>(null);
  const margin = useRef({ x: 0, y: 0, key: "" });
  const live = useRef(props);
  live.current = props;
  const me = useRef<Walker & { then: Station | null }>({ ...walker(180, 196), then: null });
  const staff = useRef({ jimmy: walker(30, 199), lang: walker(330, 199), khalid: walker(85, 212) });
  const browsers = useRef(BROWSE.map((spots, i) => ({ w: walker(spots[i % 4].x, spots[i % 4].y), at: i, rest: 1500 * i })));
  const folk = useRef(new Map<number, Walker>());
  const leaving = useRef<{ w: Walker; body: Body; look?: Look }[]>([]);
  const bodies = useRef(new Map<number, { body: Body; look: Look }>());
  const reader = useRef<Walker | null>(null);
  const readerWas = useRef<{ id: number; look: Look } | null>(null);
  const keys = useRef(new Set<Dir>());
  const bumped = useRef(false);

  const goal = (station: Station): Pt => {
    if (station === "jimmy" || station === "lang" || station === "khalid") {
      const w = staff.current[station];
      return { x: w.x + (w.x < W / 2 ? 24 : -24), y: Math.max(132, w.y + 12) };
    }
    return PLACE[station].spot;
  };
  const go = (station: Station | null, target?: Pt) => {
    const m = me.current;
    m.then = station;
    m.path = route(m, station ? goal(station) : target!);
  };

  useEffect(() => {
    if (props.goTo) go(props.goTo.station);
  }, [props.goTo]);

  useEffect(() => {
    const map: Record<string, Dir> = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", w: "up", s: "down", a: "left", d: "right" };
    const down = (e: KeyboardEvent) => {
      const dir = map[e.key.toLowerCase()];
      if (!dir || e.ctrlKey || e.metaKey || e.altKey || live.current.frozen || (e.target as Element).matches?.("input, textarea, .ab-rod, .px-slider")) return;
      e.preventDefault();
      me.current.path = [];
      me.current.then = null;
      keys.current.add(dir);
    };
    const up = (e: KeyboardEvent) => {
      const dir = map[e.key.toLowerCase()];
      if (dir) keys.current.delete(dir);
      bumped.current = false;
    };
    const drop = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", drop);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let strolls = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(64, now - last);
      last = now;
      const p = live.current;
      const r = p.state;
      const m = me.current;
      const speed = [0.07, 0.11, 0.18][p.speed - 1];

      // the player, by keys
      if (p.frozen) keys.current.clear();
      else if (keys.current.size) {
        const k = keys.current;
        const dx = (k.has("right") ? 1 : 0) - (k.has("left") ? 1 : 0), dy = (k.has("down") ? 1 : 0) - (k.has("up") ? 1 : 0);
        if (dx || dy) {
          const step = (speed * dt) / Math.hypot(dx, dy);
          const nx = m.x + dx * step, ny = m.y + dy * step;
          let moved = false;
          if (dx && walkable(nx, m.y)) { m.x = nx; moved = true; }
          if (dy && walkable(m.x, ny)) { m.y = ny; moved = true; }
          m.dir = dx ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
          if (moved) {
            const before = Math.floor(m.walked / 14);
            m.walked += speed * dt;
            if (Math.floor(m.walked / 14) !== before) sfx.step();
            m.path = [];
          } else if (!bumped.current) {
            // walking into a thing uses it
            const lender = LENDERS.find((id) => Math.abs(staff.current[id].x - m.x - dx * 14) < 16 && Math.abs(staff.current[id].y - m.y - dy * 14) < 22);
            const near = hitStation(m.x + dx * 10, m.y + dy * 10) ?? lender;
            bumped.current = true;
            if (near) { k.clear(); p.onUse(near); }
            else sfx.bump();
          }
        }
      }
      const held = keys.current.size > 0;
      advance(m, dt, speed);
      if (!m.path.length && m.then) {
        const s = m.then;
        m.then = null;
        if (s !== "jimmy" && s !== "lang" && s !== "khalid") m.dir = s === "customer" || s === "postman" ? (s === "postman" ? "left" : "down") : "up";
        p.onUse(s);
      }

      // the lenders
      for (const id of LENDERS) {
        const w = staff.current[id];
        const task = r.staff[id].task;
        if (w.task !== task) {
          w.task = task;
          const to = task === "stroll" ? { x: id === "jimmy" ? 60 + (strolls++ % 4) * 40 : 200 + (strolls++ % 4) * 30, y: 194 } : { x: SPOTS[id][task][0], y: SPOTS[id][task][1] };
          w.path = route(w, to);
        }
        advance(w, dt, 0.06);
        if (!w.path.length && task !== "stroll") w.dir = SPOTS[id][task][2];
      }

      // customers come in by the door and leave the same way
      const here = new Set(r.customers.map((c) => c.id));
      r.customers.forEach((c, i) => {
        let w = folk.current.get(c.id);
        if (!w) folk.current.set(c.id, (w = walker(DOOR.x, DOOR.y)));
        bodies.current.set(c.id, { body: c.grey ? GREY : bodyFrom(c.id), look: c.look });
        const spot = QUEUE[Math.min(i, QUEUE.length - 1)];
        // the curious and the restless wander a little while they wait
        const wander = i > 0 && !c.grey && c.id % 3 === 0 && Math.floor(now / 7000 + c.id) % 3 === 0;
        const to = wander ? { x: 250 + (c.id % 4) * 16, y: 194 + (c.id % 2) * 14 } : spot;
        const key = `${to.x},${to.y}`;
        if (w.task !== key) {
          w.task = key;
          w.path = route(w, to);
        }
        advance(w, dt, 0.055);
        if (!w.path.length) w.dir = "up";
      });
      for (const [id, w] of folk.current) {
        if (here.has(id)) continue;
        folk.current.delete(id);
        const b = bodies.current.get(id)!;
        if (r.reader?.id === id) continue;
        w.path = route(w, DOOR);
        leaving.current.push({ w, body: b.body, look: b.look });
      }
      if (r.reader && !reader.current) {
        reader.current = walker(QUEUE[0].x, QUEUE[0].y);
        reader.current.path = route(reader.current, BENCH);
      } else if (!r.reader && reader.current) {
        reader.current.path = route(reader.current, DOOR);
        leaving.current.push({ w: reader.current, body: bodyFrom(readerWas.current?.id ?? 0), look: readerWas.current?.look });
        reader.current = null;
      }
      if (r.reader) readerWas.current = r.reader;
      leaving.current = leaving.current.filter(({ w }) => w.path.length);
      leaving.current.forEach(({ w }) => advance(w, dt, 0.07));
      if (reader.current) advance(reader.current, dt, 0.05);

      browsers.current.forEach((b, i) => {
        if (!b.w.path.length && (b.rest -= dt) <= 0) {
          b.at = (b.at + 1 + (i % 2)) % BROWSE[i].length;
          b.w.path = route(b.w, BROWSE[i][b.at]);
          b.rest = 1800 + ((b.at * 1700 + i * 900) % 5200);
        }
        advance(b.w, dt, 0.035 + i * 0.004);
        if (!b.w.path.length) b.w.dir = "up";
      });

      const g = canvas.current?.getContext("2d");
      if (!g) return;

      // the camera: when the map is larger than its window, it follows you
      const c = canvas.current!;
      const vw = c.parentElement!.clientWidth, vh = c.parentElement!.clientHeight;
      const cw = c.clientWidth, ch = c.clientHeight;
      const along = (view: number, size: number, at: number) => Math.round(size <= view ? (view - size) / 2 : Math.max(view - size, Math.min(0, view / 2 - at * size)));
      const tx = along(vw, cw, m.x / W), ty = along(vh, ch, (m.y - 20) / H);
      c.style.transform = `translate(${tx}px, ${ty}px)`;
      const a = around.current;
      if (a && cw) {
        const k = cw / W;
        const mx = Math.ceil(Math.max(0, (vw - cw) / 2) / k) + 1, my = Math.ceil(Math.max(0, (vh - ch) / 2) / k) + 1;
        const key = `${mx}:${my}:${cw}`;
        if (margin.current.key !== key) {
          margin.current = { x: mx, y: my, key };
          a.width = W + mx * 2;
          a.height = H + my * 2;
          a.style.width = `${a.width * k}px`;
          a.style.height = `${a.height * k}px`;
          surround(a.getContext("2d")!, mx, my);
        }
        a.style.transform = `translate(${tx - margin.current.x * k}px, ${ty - margin.current.y * k}px)`;
      }

      room(g, r.night, now, r.pigeons);
      const items: { y: number; run: () => void }[] = PROPS.map((o) => ({ y: o.y, run: () => o.draw(g, now) }));
      items.push({ y: m.y, run: () => draw(g, m, PLAYER, now, r.look, held && m.walked ? { frame: [1, 0, 3, 0][Math.floor(m.walked / 6) % 4] } : undefined) });
      items.push({ y: POSTMAN_AT.y, run: () => draw(g, { ...walker(POSTMAN_AT.x, POSTMAN_AT.y) }, POSTMAN, now) });
      for (const id of LENDERS) {
        const w = staff.current[id];
        const s = r.staff[id];
        const there = !w.path.length;
        const reading = there && !!s.book;
        items.push({ y: w.y, run: () => {
          draw(g, w, BODIES[id], now, undefined, reading ? { arms: "book", dir: "down" } : there && s.task === "phone" ? { arms: "phone" } : there && s.task === "tidy" && Math.floor(now / 500) % 2 ? { arms: "up" } : undefined);
          if (reading) heldBook(g, Math.round(w.x) - 7, Math.round(w.y) - 9, COVERS[s.book!] ?? "#5a3820", now);
          if (there && s.task === "pigeon") px(g, w.x - 3, w.y - 34 + (Math.floor(now / 300) % 2), 6, 3, "#c6ccd1");
        } });
      }
      r.customers.forEach((c) => {
        const w = folk.current.get(c.id)!;
        items.push({ y: w.y, run: () => {
          draw(g, w, bodies.current.get(c.id)!.body, now, c.look);
          if (c.paper && !w.path.length) { px(g, w.x + 6, w.y - 12, 6, 7, "#f4ecd6"); px(g, w.x + 7, w.y - 10, 4, 1, "#6a5c48"); px(g, w.x + 7, w.y - 8, 3, 1, "#6a5c48"); }
        } });
      });
      browsers.current.forEach((b, i) => items.push({ y: b.w.y, run: () => {
        draw(g, b.w, bodyFrom(900 + i * 7), now, undefined, !b.w.path.length && i % 2 ? { arms: "book", dir: "down" } : undefined);
        if (!b.w.path.length && i % 2) heldBook(g, Math.round(b.w.x) - 7, Math.round(b.w.y) - 9, Object.values(COVERS)[i], now);
      } }));
      // the shop cat paces the back of the floor
      const t = (now / 90) % 560;
      const cat = { x: t < 280 ? 30 + t : 590 - t, y: 231, left: t >= 280 };
      items.push({ y: cat.y, run: () => {
        const x = Math.round(cat.x), step = Math.floor(now / 160) % 2;
        px(g, x - 5, cat.y - 6, 10, 5, "#3b2c22");
        px(g, cat.left ? x - 9 : x + 4, cat.y - 9, 5, 5, "#3b2c22");
        px(g, cat.left ? x - 9 : x + 4, cat.y - 10, 1, 1, "#3b2c22"); px(g, cat.left ? x - 5 : x + 8, cat.y - 10, 1, 1, "#3b2c22");
        px(g, cat.left ? x + 5 : x - 6, cat.y - 9 - step, 1, 5, "#3b2c22");
        px(g, x - 4 + step, cat.y - 1, 1, 2, "#2a1f18"); px(g, x + 3 - step, cat.y - 1, 1, 2, "#2a1f18");
      } });
      leaving.current.forEach((l) => items.push({ y: l.w.y, run: () => draw(g, l.w, l.body, now, l.look) }));
      if (reader.current) {
        const w = reader.current;
        items.push({ y: Math.max(w.y, 263), run: () => {
          draw(g, w, bodyFrom(readerWas.current?.id ?? 0), now, readerWas.current?.look, w.path.length ? undefined : { dir: "down", sit: true, arms: "book" });
          if (!w.path.length) heldBook(g, w.x - 7, w.y - 10, "#f4ecd6", 0);
        } });
      }
      items.sort((a, b) => a.y - b.y).forEach((o) => o.run());
      lights(g, r.night, now, r.emergency?.kind ?? null, r.emergency?.grow ?? 0);

      // names, and who wants you
      const blink = Math.floor(now / 350) % 2;
      const bang = (x: number, y: number, c = "#ffd45a") => { px(g, x - 3, y - 10, 7, 11, "#2a1c12"); px(g, x - 1, y - 8, 3, 5, c); px(g, x - 1, y - 2, 3, 2, c); };
      g.font = '12px "Fusion Pixel 12px Proportional TC", monospace';
      g.textBaseline = "top";
      g.textAlign = "center";
      const tag = (text: string, x: number, y: number) => {
        const w = Math.ceil(g.measureText(text).width) + 4;
        const left = Math.round(Math.max(1, Math.min(W - w - 1, x - w / 2)));
        px(g, left, y, w, 13, "#20160fcc");
        g.fillStyle = "#f6ead0";
        g.fillText(text, left + w / 2, y);
      };
      for (const id of LENDERS) {
        const w = staff.current[id];
        tag(r.names[id], w.x, Math.round(w.y) - 41);
        if (r.ringing === id && blink) bang(Math.round(w.x) + 20, Math.round(w.y) - 30);
      }
      tag("POSTman", POSTMAN_AT.x, 3);
      if (r.emergency && blink) bang(POSTMAN_AT.x + 34, 34, "#ff7a4a");
      if (r.ringing === "store" && blink) bang(228, 204);
      const first = r.customers[0] && folk.current.get(r.customers[0].id);
      if (first && !first.path.length && blink) bang(first.x, first.y - 26);
      if (r.unread && blink) bang(282, 88);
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
      const most = Math.min((el.clientWidth * dpr) / W, (el.clientHeight * dpr) / H);
      // the shop is the whole window: a whole step only while it wastes little
      let k = (most >= 1 && Math.floor(most) >= most * 0.92 ? Math.floor(most) : most) / dpr;
      // a tall or very wide window would leave the map small: fill it, and let the camera follow
      if (H * k < el.clientHeight * 0.8) k = Math.max(k, Math.min(el.clientHeight / H, el.clientWidth / 150));
      c.style.width = `${Math.floor(W * k)}px`;
      c.style.height = `${Math.floor(H * k)}px`;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);

  return (
    <div className="mapview shop-floor" ref={box}>
      <canvas ref={around} className="pixelated surround" aria-hidden />
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="pixelated"
        role="img"
        aria-label={props.label}
        onPointerDown={(e) => {
          if (live.current.frozen) return;
          const b = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - b.left) / b.width) * W, y = ((e.clientY - b.top) / b.height) * H;
          const who = LENDERS.find((id) => Math.abs(staff.current[id].x - x) < 14 && y > staff.current[id].y - 42 && y < staff.current[id].y + 4);
          const someone = live.current.state.customers.some((c) => {
            const w = folk.current.get(c.id);
            return w && Math.abs(w.x - x) < 10 && y > w.y - 24 && y < w.y + 4;
          });
          const station = who ?? (someone ? "customer" : hitStation(x, y));
          if (station) go(station);
          else go(null, { x, y });
          sfx.click();
        }}
      />
    </div>
  );
}
