import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { setAudio, sfx } from "./game/audio";
import { BOOK_NAMES, INFO, NAMES, WIKI, translate, type Key, type Lang, type Msg } from "./game/i18n";
import { SPRITE_ART, bookArt, OP_MARK } from "./game/icons";
import { calc, format, inMind, parse, type Op } from "./game/math";
import { MODULE_NAMES, type ModuleName } from "./game/modules";
import { PIGEONS_PER_LEVEL, fetchAnswer, type Pigeon } from "./game/pigeon";
import { DELTA, DOOR_CELL, EXIT, HEIGHT, NOTE, START, WIDTH, drawWorld, linked, type Bird, type Cell, type Dir } from "./game/world";
import { Executor, type Block } from "./ui/Executor";
import { KnowledgeBook, newBook } from "./ui/KnowledgeBook";
import { PigeonPost, birdRows } from "./ui/PigeonPost";
import { Art, Btn, Icon, Scroll, Slider, Stepper, Toggle, Win, cx, startDrag, wasDragged } from "./ui/pixel";
import { fitUnit, unit } from "./ui/scale";

const SHEET = ["@calculate", "2", "+", "2"];
const SPEEDS = [0.45, 0.7, 1.1];
const THINK = [900, 550, 250];
const OPS: Op[] = ["add", "sub", "mul", "div"];
const INVENTORY = 6;
const MATH: Partial<Record<ModuleName, Op>> = { Adder: "add", Subtractor: "sub", Multiplier: "mul", Divider: "div" };

type Home = { at: "shelf" } | { at: "inv"; slot: number };
type Place = Home | { at: "floor"; cell: Cell; armed: boolean; from: Home };

const spot = ([x, y]: Cell) => ({ px: 4 + x * 32 + 8, py: 4 + y * 32 + 9 });
const sameCell = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

const fresh = () => ({
  cell: START as Cell,
  dir: "down" as Dir,
  ...spot(START),
  walked: 0,
  steps: 0,
  turn: 0,
  mem: Array<string | null>(8).fill(null),
  marked: [] as number[],
  held: null as string | null,
  script: [] as Block[],
  nextId: 1,
  appended: 0,
  current: null as number | null,
  running: false,
  runId: 0,
  pigeons: [] as Pigeon[],
  /** the pigeon's letter is open, so the Rememberer can read it */
  reading: false,
  toast: null as { id: number; key: Key } | null,
  on: { Mover: true, Feeler: true },
  busy: null as ModuleName | null,
  act: null as "knock" | "kick" | null,
  actAt: 0,
  unlocked: false,
  paper: null as "door" | "note" | null,
  book: null as Op | null,
  pick: null as { id: string; text: string } | null,
  places: { add: { at: "shelf" }, sub: { at: "shelf" }, mul: { at: "shelf" }, div: { at: "shelf" } } as Record<Op, Place>,
  pages: { add: newBook(), sub: newBook(), mul: newBook(), div: newBook() },
  phase: "play" as "play" | "over" | "won",
  ticker: null as { name?: ModuleName; msg: Msg } | null,
});

const stored = (): Lang => {
  try {
    const v = localStorage.getItem("mp-lang");
    if (v === "en" || v === "zh") return v;
  } catch {
    /* storage may be blocked */
  }
  return /^zh\b.*(TW|HK|MO|Hant)/i.test(navigator.language) ? "zh" : "en";
};

export default function App() {
  const game = useRef(fresh());
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  const s = game.current;

  const canvas = useRef<HTMLCanvasElement>(null);
  const mapview = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const view = useRef({ w: 0, h: 0 });
  const flights = useRef(new Set<AbortController>());
  const touched = useRef<{ x: number; y: number } | null>(null);
  const timers = useRef<number[]>([]);
  const hovered = useRef<{ kind: "sprite" } | { kind: "book"; op: Op } | null>(null);
  const [lang, setLang] = useState<Lang>(stored);
  const [modal, setModal] = useState<null | "wiki" | "setup" | "pigeon">(null);
  const [page, setPage] = useState(0);
  const [volume, setVolume] = useState(6);
  const [soundOn, setSoundOn] = useState(true);
  const [walk, setWalk] = useState(2);
  const [think, setThink] = useState(2);
  const [invert, setInvert] = useState(false);
  const [fit, setFit] = useState(fitUnit);
  const modalRef = useRef(modal);
  modalRef.current = modal;
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const walkRef = useRef(walk);
  walkRef.current = walk;

  const t = (k: Key, ...a: (string | number)[]) => translate(lang, k, ...a);
  /** "@key" is a translated word, "#op" a book, "!Name" a sprite. */
  const show = (v: string | number): string => {
    const x = String(v);
    if (x.includes(" ")) return x.split(" ").map(show).join(" ");
    if (x.startsWith("@")) return t(x.slice(1) as Key);
    if (x.startsWith("#")) return BOOK_NAMES[lang][x.slice(1) as Op];
    if (x.startsWith("!")) return NAMES[lang][x.slice(1) as ModuleName];
    return x;
  };
  const say = ([k, ...a]: Msg) => t(k, ...a.map(show));

  useEffect(() => setAudio(volume / 10, !soundOn), [volume, soundOn]);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.title = lang === "zh" ? "馬修的謎題" : "Matthew's Puzzle";
    try {
      localStorage.setItem("mp-lang", lang);
    } catch {
      /* storage may be blocked */
    }
  }, [lang]);

  useEffect(() => {
    const onResize = () => setFit(fitUnit());
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const el = mapview.current!;
    const ro = new ResizeObserver(() => (view.current = { w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const tell = (msg: Msg, name?: ModuleName) => {
    game.current.ticker = { name, msg };
  };
  const deny = (msg: Msg, name?: ModuleName) => {
    tell(msg, name);
    sfx.deny();
    refresh();
  };
  const feel = (key: Key) => {
    if (game.current.on.Feeler) tell([key], "Feeler");
  };
  const setOut = (id: number | undefined, out: Msg) => {
    if (id === undefined) return;
    const g = game.current;
    g.script = g.script.map((b) => (b.id === id ? { ...b, out } : b));
  };
  const walking = () => {
    const g = game.current;
    const at = spot(g.cell);
    return g.px !== at.px || g.py !== at.py;
  };

  const ahead = (): "door" | "wall" | "gap" => {
    const g = game.current;
    const [dx, dy] = DELTA[g.dir];
    const next: Cell = [g.cell[0] + dx, g.cell[1] + dy];
    if (sameCell(g.cell, DOOR_CELL) && g.dir === "up") return g.unlocked ? "gap" : "door";
    if (sameCell(g.cell, EXIT) && g.dir === "down") return "gap";
    return linked(g.cell, next) ? "gap" : "wall";
  };

  const move = (dir: Dir) => {
    const g = game.current;
    if (g.phase !== "play" || g.paper || g.book) return;
    if (!g.on.Mover) return deny(["noLegs"]);
    const at = spot(g.cell);
    if (g.px !== at.px || g.py !== at.py) return; // still mid-step
    const turned = g.dir !== dir;
    g.dir = dir;
    if (ahead() === "gap") {
      const [dx, dy] = DELTA[dir];
      // once you step away, a dropped book can be picked up again
      for (const op of OPS) {
        const p = g.places[op];
        if (p.at === "floor") g.places[op] = { ...p, armed: true };
      }
      g.cell = [g.cell[0] + dx, g.cell[1] + dy];
      g.steps++;
      sfx.step();
      later(() => sfx.step(), 130);
      feel("floor");
    } else {
      if (turned) sfx.turn();
      if (g.on.Feeler) {
        sfx.bump();
        feel("solid");
      }
    }
    refresh();
  };

  const run = (name: ModuleName, block?: number) => {
    const g = game.current;
    if (g.phase !== "play") return;
    if (name === "Mover" || name === "Feeler") {
      if (g.on[name]) {
        setOut(block, ["alreadyRunning"]);
        return deny(["alreadyRunning"], name);
      }
      g.on = { ...g.on, [name]: true };
      g.turn++;
      setOut(block, ["running"]);
      tell(["running"], name);
      sfx.snap();
      return refresh();
    }
    if (g.busy) return deny(["busy", `!${g.busy}`]);
    g.busy = name;
    g.turn++;
    setOut(block, ["noLegs"]);
    tell(["noLegs"], name);
    sfx.run();

    const target = ahead();
    let delay = THINK[think - 1];
    if (name === "Knocker" || name === "Kicker") {
      g.act = name === "Knocker" ? "knock" : "kick";
      g.actAt = performance.now();
      delay = name === "Kicker" && target === "door" ? 700 : 450;
      if (target === "gap") sfx.swish();
      else if (name === "Knocker") (target === "door" ? sfx.knockDoor : sfx.knockWall)();
      else (target === "door" ? sfx.kickDoor : sfx.kickWall)();
    }

    later(() => {
      if (game.current !== g) return;
      const out = resolve(name, target);
      setOut(block, out);
      g.busy = null;
      tell(out, name);
      refresh();
    }, delay);
    refresh();
  };

  const resolve = (name: ModuleName, target: "door" | "wall" | "gap"): Msg => {
    const g = game.current;
    const marked = g.marked.filter((i) => g.mem[i] !== null);
    const free = g.mem.indexOf(null);
    const put = (v: string) => {
      g.mem = g.mem.map((m, i) => (i === free ? v : m));
    };
    const fail = (...why: Msg): Msg => {
      sfx.deny();
      return why;
    };

    const op = MATH[name];
    if (op) {
      const values = marked.map((i) => parse(g.mem[i]!));
      if (values.length !== 2 || values.some((v) => v === null)) return fail("needTwo");
      const [a, b] = values as bigint[];
      if (!inMind(a) || !inMind(b)) return fail("tooBig");
      const result = calc(op, a, b);
      if (!result) return fail("byZero");
      g.held = format(result.value);
      g.marked = [];
      sfx.add();
      return ["holding"];
    }

    switch (name) {
      case "Looker": {
        const now = ahead();
        sfx.look();
        const note = sameCell(g.cell, NOTE.cell) && g.dir === NOTE.dir;
        if (now === "door" || note) {
          if (!g.book) {
            g.paper = note ? "note" : "door";
            g.pick = null;
            later(() => sfx.paper(), 80);
          }
          return note ? ["seesNote"] : ["reads", SHEET.join(" ")];
        }
        return [now === "wall" ? "bricks" : "floor"];
      }
      case "Rememberer": {
        if ((!g.paper && !g.book && !g.reading) || !g.pick) return fail("noInput");
        if (free < 0) return fail("memoryFull");
        const piece = g.pick.text;
        put(piece);
        g.pick = null;
        sfx.remember();
        return ["held", piece];
      }
      case "Forgetter": {
        if (!marked.length) return fail("noneMarked");
        g.mem = g.mem.map((m, i) => (marked.includes(i) ? null : m));
        g.marked = [];
        sfx.forget();
        return ["emptied", marked.length];
      }
      case "Retriever": {
        if (g.held === null) return fail("nothingHeld");
        if (free < 0) return fail("memoryFull");
        const value = g.held;
        put(value);
        g.held = null;
        sfx.retrieve();
        return ["got", value];
      }
      case "Answerer": {
        if (!marked.length) return fail("noneMarked");
        const said = marked.map((i) => g.mem[i]).join(" ");
        g.marked = [];
        sfx.say();
        if (target !== "door" || ahead() !== "door") return ["said", said];
        if (said === "4") {
          g.unlocked = true;
          later(() => sfx.door(), 250);
          return ["doorOpen", said];
        }
        later(() => sfx.deny(), 300);
        return ["doorShut", said];
      }
      case "Knocker":
        g.act = null;
        return [target === "gap" ? "hitNothing" : "knocked"];
      case "Kicker":
        g.act = null;
        if (target === "door") {
          g.phase = "over";
          g.paper = null;
          g.book = null;
          g.reading = false;
          setModal(null);
          later(() => sfx.gameOver(), 350);
          return ["kickedDoor"];
        }
        return [target === "gap" ? "hitNothing" : "kicked"];
      default:
        return ["noLegs"];
    }
  };

  const restart = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    flights.current.forEach((f) => f.abort());
    flights.current.clear();
    game.current = fresh();
    setModal(null);
    refresh();
  };

  const lookAway = () => {
    sfx.paper();
    const g = game.current;
    g.paper = null;
    g.book = null;
    g.pick = null;
    refresh();
  };

  const openBook = (op: Op) => {
    const g = game.current;
    if (g.phase !== "play") return;
    g.book = op;
    g.pick = null;
    sfx.paper();
    refresh();
  };

  const dropBook = (op: Op) => {
    const g = game.current;
    const p = g.places[op];
    if (g.phase !== "play" || p.at === "floor") return;
    g.places[op] = { at: "floor", cell: g.cell, armed: false, from: p };
    if (g.book === op) {
      g.book = null;
      g.pick = null;
    }
    hovered.current = null;
    tell(["dropped", `#${op}`]);
    sfx.forget();
    refresh();
  };

  const stow = (op: Op, to: Home) => {
    const g = game.current;
    if (g.places[op].at === "floor") return;
    if (to.at === "inv" && OPS.some((o) => {
      const p = g.places[o];
      return o !== op && p.at === "inv" && p.slot === to.slot;
    })) return sfx.deny();
    g.places[op] = to;
    sfx.snap();
    refresh();
  };

  const mark = (i: number) => {
    const g = game.current;
    if (g.mem[i] === null) return;
    const has = g.marked.includes(i);
    g.marked = has ? g.marked.filter((m) => m !== i) : [...g.marked, i];
    (has ? sfx.down : sfx.up)();
    refresh();
  };

  const stopBody = (name: "Mover" | "Feeler") => {
    const g = game.current;
    g.on = { ...g.on, [name]: false };
    tell(["removed"], name);
    sfx.forget();
    refresh();
  };

  // ---------- the script ----------
  const addBlock = (name: ModuleName, index?: number) => {
    const g = game.current;
    const block: Block = { id: g.nextId++, name, dir: g.dir, out: null };
    const at = index ?? g.script.length;
    g.script = [...g.script.slice(0, at), block, ...g.script.slice(at)];
    if (index === undefined) g.appended++;
    sfx.snap();
    refresh();
  };
  const moveBlock = (id: number, index: number) => {
    const g = game.current;
    const from = g.script.findIndex((b) => b.id === id);
    if (from < 0) return;
    const rest = g.script.filter((b) => b.id !== id);
    rest.splice(Math.max(0, index > from ? index - 1 : index), 0, g.script[from]);
    g.script = rest;
    sfx.snap();
    refresh();
  };
  const removeBlock = (id: number) => {
    const g = game.current;
    g.script = g.script.filter((b) => b.id !== id);
    sfx.forget();
    refresh();
  };
  const turnBlock = (id: number) => {
    const g = game.current;
    const order: Dir[] = ["up", "right", "down", "left"];
    g.script = g.script.map((b) => (b.id === id ? { ...b, dir: order[(order.indexOf(b.dir) + 1) % 4], out: null } : b));
    refresh();
  };

  /** Carry out one block. */
  const exec = (id: number) => {
    const g = game.current;
    const b = g.script.find((x) => x.id === id);
    if (!b || g.phase !== "play") return;
    if (b.name === "Mover") {
      if (!g.on.Mover) g.on = { ...g.on, Mover: true };
      if (g.paper || g.book) return;
      const before = g.cell;
      move(b.dir);
      setOut(id, g.cell !== before ? [g.on.Feeler ? "floor" : "running"] : [g.on.Feeler ? "solid" : "noLegs"]);
      return refresh();
    }
    if (b.name === "Feeler" && g.on.Feeler) {
      const out: Key = ahead() === "gap" ? "floor" : "solid";
      setOut(id, [out]);
      tell([out], "Feeler");
      return refresh();
    }
    run(b.name, id);
  };

  const sleep = (ms: number) => new Promise<void>((done) => later(done, ms));

  const stopScript = () => {
    const g = game.current;
    g.runId++;
    g.running = false;
    g.current = null;
    sfx.down();
    refresh();
  };

  // one block at a time; it waits while something is being read
  const runScript = async () => {
    const g = game.current;
    if (g.phase !== "play") return;
    const token = ++g.runId;
    g.running = true;
    sfx.run();
    refresh();
    const alive = () => game.current === g && g.runId === token && g.phase === "play";
    const settle = async () => {
      while (alive() && (g.busy || g.paper || g.book || modalRef.current || walking())) await sleep(80);
    };
    for (const id of g.script.map((b) => b.id)) {
      await settle();
      if (!alive()) break;
      if (!g.script.some((b) => b.id === id)) continue;
      g.current = id;
      latest.current.exec(id);
      refresh();
      await sleep(THINK[think - 1] * 0.6 + 120);
      while (alive() && (g.busy || walking())) await sleep(80);
    }
    if (game.current !== g || g.runId !== token) return;
    g.running = false;
    g.current = null;
    refresh();
  };
  // the runner outlives renders, so it calls through to the newest handlers
  const latest = useRef({ exec });
  latest.current = { exec };

  // ---------- Query Pigeons ----------
  const notify = (key: Key) => {
    const g = game.current;
    const id = g.nextId++;
    g.toast = { id, key };
    later(() => {
      if (g.toast?.id === id) {
        g.toast = null;
        refresh();
      }
    }, 5000);
  };

  const openPigeons = () => {
    const g = game.current;
    if (g.phase !== "play") return;
    g.reading = true;
    g.toast = null;
    g.pick = null;
    g.pigeons.forEach((b) => b.status === "home" && (b.seen = true));
    sfx.paper();
    setModal("pigeon");
  };

  const closeModal = () => {
    const g = game.current;
    if (g.reading) {
      g.reading = false;
      g.pick = null;
    }
    setModal(null);
  };

  const send = (query: string) => {
    const g = game.current;
    if (g.phase !== "play" || g.pigeons.length >= PIGEONS_PER_LEVEL) return;
    const bird: Pigeon = { id: g.nextId++, q: query, status: "out", a: "", seen: false, left: performance.now(), landed: 0 };
    g.pigeons = [...g.pigeons, bird];
    const flight = new AbortController();
    flights.current.add(flight);
    tell(["pigeonSent"]);
    sfx.swish();
    closeModal(); // watch it leave
    const journey = new Promise<void>((done) => window.setTimeout(done, 2800));
    Promise.all([fetchAnswer(query, flight.signal), journey])
      .then(([res]) => {
        if (game.current !== g) return;
        if ("answer" in res) {
          bird.a = res.answer;
          bird.status = "home";
          bird.landed = performance.now();
          bird.seen = g.reading;
          tell(["pigeonLanded"]);
          notify("pigeonLanded");
          sfx.retrieve();
        } else {
          // an empty-handed pigeon does not use up one of the two
          g.pigeons = g.pigeons.filter((b) => b !== bird);
          const key: Key = res.fail === "declined" ? "pigeonDeclined" : "pigeonLost";
          tell([key]);
          notify(key);
          sfx.deny();
        }
        refresh();
      })
      .catch(() => {})
      .finally(() => flights.current.delete(flight));
    refresh();
  };

  // latest handlers for the long-lived listeners
  const api = useRef({ move, lookAway, modal, dropBook, deny, closeModal });
  api.current = { move, lookAway, modal, dropBook, deny, closeModal };

  useEffect(() => {
    const keys: Record<string, Dir> = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", w: "up", s: "down", a: "left", d: "right" };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const g = game.current;
      if (e.key === "Escape") {
        if (api.current.modal) {
          sfx.down();
          api.current.closeModal();
        } else if (g.paper || g.book) api.current.lookAway();
        return;
      }
      if (api.current.modal) return;
      const key = e.key.toLowerCase();
      if (key === "q" && !e.repeat) {
        const h = hovered.current;
        if (g.book) api.current.dropBook(g.book);
        else if (h?.kind === "book") api.current.dropBook(h.op);
        else if (h?.kind === "sprite") api.current.deny(["keepSprite"]);
        return;
      }
      const dir = keys[key];
      if (dir && !g.book) {
        e.preventDefault();
        api.current.move(dir);
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  // animation loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const g = game.current;
      const dt = Math.min(3, (now - last) / (1000 / 60));
      last = now;
      const to = spot(g.cell);
      const speed = SPEEDS[walkRef.current - 1] * dt;
      const toward = (a: number, b: number) => (Math.abs(b - a) <= speed ? b : a + Math.sign(b - a) * speed);
      const moving = g.px !== to.px || g.py !== to.py;
      if (moving) {
        g.px = toward(g.px, to.px);
        g.py = toward(g.py, to.py);
        g.walked += speed;
      } else if (g.phase === "play") {
        for (const op of OPS) {
          const p = g.places[op];
          if (p.at !== "floor" || !p.armed || !sameCell(p.cell, g.cell)) continue;
          const from = p.from;
          const taken = from.at === "inv" && OPS.some((o) => {
            const q = g.places[o];
            return q.at === "inv" && q.slot === from.slot;
          });
          g.places[op] = taken ? { at: "shelf" } : from;
          g.ticker = { msg: ["pickedUp", `#${op}`] };
          sfx.retrieve();
          setVersion((v) => v + 1);
        }
        if (sameCell(g.cell, EXIT)) {
          g.phase = "won";
          g.paper = null;
          g.book = null;
          g.reading = false;
          sfx.win();
          setModal(null);
          setVersion((v) => v + 1);
        }
      }
      // the camera: centre the map, or follow the Mover when it does not all fit
      if (screen.current) {
        const u = unit();
        const axis = (room: number, size: number, at: number) => {
          const full = (size + 4) * u;
          const off = room >= full ? (room - full) / 2 : Math.min(0, Math.max(room - full, room / 2 - (at + 2) * u));
          return Math.round(off / u) * u;
        };
        screen.current.style.transform = `translate(${axis(view.current.w, WIDTH, g.px + 8)}px, ${axis(view.current.h, HEIGHT, g.py + 10)}px)`;
      }
      // nothing to repaint while the map is dimmed behind a note or a book
      const ctx = canvas.current?.getContext("2d");
      if (!ctx || g.paper || g.book) return;
      const shaking = g.act === "kick" && now - g.actAt < 300;
      const bob = !moving && Math.floor(now / 600) % 2 ? 1 : 0;
      const birds = g.pigeons.flatMap((b, k): Bird[] => {
        const side = k ? 1 : -1;
        const perch = { x: Math.round(g.px) + (k ? 9 : -2) + side * 3, y: Math.round(g.py) + 4 + bob };
        const home = b.status === "home";
        const t = (now - (home ? b.landed : b.left)) / 1500;
        if (t >= 1) return home ? [{ ...perch, frame: 0, flip: k === 1 }] : [];
        const away = home ? 1 - t : t; // 0 = on the shoulder
        return [{
          x: Math.round(perch.x + side * away * 130),
          y: Math.round(perch.y - away * (perch.y + 16) - Math.sin(away * Math.PI) * 18),
          frame: Math.floor(now / 110) % 2 ? 1 : 2,
          flip: home ? side > 0 : side < 0,
        }];
      });
      drawWorld(ctx, {
        birds,
        x: Math.round(g.px),
        y: Math.round(g.py),
        dir: g.dir,
        frame: moving ? [1, 0, 2, 0][Math.floor(g.walked / 7) % 4] : 0,
        bob,
        act: g.act && now - g.actAt < 320 ? g.act : null,
        open: g.unlocked,
        shake: shaking ? (Math.floor(now / 40) % 2 ? 2 : -2) : 0,
        drops: OPS.flatMap((op) => {
          const p = g.places[op];
          return p.at === "floor" ? [{ cell: p.cell, mark: OP_MARK[op] }] : [];
        }),
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ---------- pieces of the screen ----------
  const hover = (what: NonNullable<typeof hovered.current>) => ({
    onPointerEnter: () => (hovered.current = what),
    onPointerLeave: () => (hovered.current = null),
    onFocus: () => (hovered.current = what),
    onBlur: () => (hovered.current = null),
  });

  const bookButton = (op: Op) => (
    <button
      type="button"
      className="item"
      aria-label={BOOK_NAMES[lang][op]}
      {...hover({ kind: "book", op })}
      onPointerDown={(e: RPointerEvent) =>
        startDrag(e, BOOK_NAMES[lang][op], (to) => {
          if (to === "map") dropBook(op);
          else if (to.startsWith("inv:")) stow(op, { at: "inv", slot: Number(to.slice(4)) });
          else if (to === "shelf") stow(op, { at: "shelf" });
        })
      }
      onClick={() => {
        if (!wasDragged()) openBook(op);
      }}
    >
      <Art rows={bookArt(op)} />
      <span className="tip">{BOOK_NAMES[lang][op]}</span>
    </button>
  );

  const memory = (
    <div className="memory" role="group" aria-label={t("memory")}>
      <span className="label">{t("memory")}</span>
      <div className="slots">
        {s.mem.map((v, i) => {
          const order = s.marked.filter((m) => s.mem[m] !== null).indexOf(i);
          return (
            <button
              key={i}
              type="button"
              className={cx("slot", v !== null && "full", order >= 0 && "marked")}
              aria-label={`${t("slot")} ${i + 1} ${v === null ? t("empty") : show(v)}`}
              title={v === null ? undefined : show(v)}
              aria-pressed={order >= 0}
              onPointerDown={(e) => {
                if (v === null) return;
                startDrag(e, show(v), (to) => {
                  if (to.startsWith("block:") && !game.current.marked.includes(i)) mark(i);
                });
              }}
              onClick={() => {
                if (!wasDragged()) mark(i);
              }}
            >
              <span>{v === null ? "-" : show(v)}</span>
              {order >= 0 && <b>{order + 1}</b>}
            </button>
          );
        })}
      </div>
      <span className={cx("mind", s.held !== null && "has")}>{t("mind")} {s.held === null ? "-" : "?"}</span>
    </div>
  );

  const ticker = (
    <p className="ticker" aria-live="polite">
      {s.ticker ? `${s.ticker.name ? `${NAMES[lang][s.ticker.name]} > ` : ""}${say(s.ticker.msg)}` : "_"}
    </p>
  );

  /** Shown under a note or an open book. */
  const recall = (
    <>
      {ticker}
      {memory}
      <div className="look-actions">
        <span className="pick-now">{s.pick ? t("picked", show(s.pick.text)) : "\u00a0"}</span>
        <Btn className="recall" onClick={() => run("Rememberer")} silent on={s.busy === "Rememberer"}>
          <Art rows={SPRITE_ART.Rememberer} />
          {NAMES[lang].Rememberer}
        </Btn>
      </div>
    </>
  );

  const pick = (id: string, text: string) => {
    game.current.pick = { id, text };
    sfx.click();
    refresh();
  };

  const piece = (text: string, id: string, word?: boolean) => (
    <button
      key={id}
      type="button"
      className={cx("piece", word && "word", s.pick?.id === id && "picked")}
      aria-pressed={s.pick?.id === id}
      onClick={() => {
        if (!wasDragged()) pick(id, text);
      }}
    >
      {show(text)}
    </button>
  );

  const pad = (dir: Dir) => (
    <Btn silent className={`pad-${dir}`} aria-label={`${t("walk")} ${dir}`} onClick={() => move(dir)}>
      <Icon name={dir} />
    </Btn>
  );

  // swipe to walk that way; tap to walk toward the finger
  const mapUp = (e: RPointerEvent) => {
    const from = touched.current;
    touched.current = null;
    if (!from || !canvas.current) return;
    let dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < 16) {
      const r = canvas.current.getBoundingClientRect();
      dx = (e.clientX - r.left) / unit() - (s.px + 8);
      dy = (e.clientY - r.top) / unit() - (s.py + 10);
      if (Math.hypot(dx, dy) < 14) {
        if (s.pigeons.some((b) => b.status === "home")) openPigeons();
        return;
      }
    }
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  const birdsLeft = PIGEONS_PER_LEVEL - s.pigeons.length;
  const unread = s.pigeons.filter((b) => b.status === "home" && !b.seen).length;

  const wiki = WIKI[lang];

  return (
    <div className={cx("root", fit.wide ? "wide" : "stack", invert && "negative")} onContextMenu={(e) => e.preventDefault()}>
      <header className="top">
        {fit.titled && <h1>{t("title")}</h1>}
        <span className="turn">{t("turn")} {String(s.turn).padStart(3, "0")}</span>
        <nav>
          <Btn aria-label={t("wiki")} onClick={() => setModal("wiki")}><Icon name="book" />{fit.wide && t("wiki")}</Btn>
          <Btn aria-label={t("setup")} onClick={() => setModal("setup")}><Icon name="gear" />{fit.wide && t("setup")}</Btn>
          <Btn aria-label={t("restart")} onClick={restart}><Icon name="again" />{fit.wide && t("restart")}</Btn>
        </nav>
      </header>

      <div className="board">
        <main className="stage">
          <div
            className="mapview"
            ref={mapview}
            data-drop="map"
            onPointerDown={(e) => (touched.current = { x: e.clientX, y: e.clientY })}
            onPointerUp={mapUp}
          >
            <div className="screen" ref={screen}>
              <canvas ref={canvas} width={WIDTH} height={HEIGHT} style={{ width: `calc(var(--u) * ${WIDTH})`, height: `calc(var(--u) * ${HEIGHT})` }} role="img" aria-label={t("maze")} />
            </div>
          </div>
          {(coarse || !fit.wide) && (
            <div className="pad">
              {pad("up")}
              {pad("left")}
              {pad("down")}
              {pad("right")}
            </div>
          )}
          {ticker}
          {memory}
          <div className="toolbar">
            <section className="group">
              <h2>{t("books")}</h2>
              <div className="cells">
                {OPS.map((op) => (
                  <div key={op} className={cx("cell", s.places[op].at !== "shelf" && "ghosted")} data-drop="shelf">
                    {s.places[op].at === "shelf" ? bookButton(op) : <Art rows={bookArt(op)} />}
                  </div>
                ))}
              </div>
            </section>
            <section className="group">
              <h2>{t("inventory")}</h2>
              <div className="cells">
                {Array.from({ length: INVENTORY }, (_, slot) => {
                  const op = OPS.find((o) => {
                    const p = s.places[o];
                    return p.at === "inv" && p.slot === slot;
                  });
                  return (
                    <div key={slot} className="cell" data-drop={`inv:${slot}`} aria-label={`${t("inventory")} ${slot + 1}`}>
                      {op && bookButton(op)}
                    </div>
                  );
                })}
              </div>
            </section>
            <section className="group">
              <h2>{t("pigeonShort")}</h2>
              <Btn silent className={cx("pigeon-btn", unread > 0 && "news")} aria-label={`${t("pigeon")} ${birdsLeft}/${PIGEONS_PER_LEVEL}`} onClick={openPigeons}>
                <Icon name="pigeon" />
                <span>{birdsLeft}/{PIGEONS_PER_LEVEL}</span>
              </Btn>
            </section>
          </div>
        </main>

        <Executor
          lang={lang}
          script={s.script}
          appended={s.appended}
          current={s.current}
          running={s.running}
          busy={s.busy}
          on={s.on}
          say={(b) => (b.out ? say(b.out) : null)}
          onUse={(n) => run(n)}
          onAdd={addBlock}
          onMove={moveBlock}
          onRemove={removeBlock}
          onTurn={turnBlock}
          onUseBlock={(id) => { if (!s.running) exec(id); }}
          onRun={runScript}
          onStop={stopScript}
          onClear={() => { stopScript(); game.current.script = []; refresh(); }}
          onHalt={stopBody}
          onKeep={() => deny(["keepSprite"])}
          onHover={(over) => (hovered.current = over ? { kind: "sprite" } : null)}
        />
      </div>

      {s.toast && (
        <button type="button" className="toast" role="status" onClick={openPigeons}>
          <Art rows={birdRows(0)} />
          <span>{t(s.toast.key)}</span>
        </button>
      )}

      {s.paper && s.phase === "play" && (
        <div className="veil look">
          <div className="look-center" role="dialog" aria-modal="true" aria-label={NAMES[lang].Looker}>
            <div className="paper">
              <i className="pin" />
              {s.paper === "door" ? (
                <>
                  {piece(SHEET[0], "door0", true)}
                  <div className="sum">{[1, 2, 3].map((i) => piece(SHEET[i], `door${i}`))}</div>
                </>
              ) : (
                piece("@note", "note", true)
              )}
            </div>
            {recall}
            <Btn silent autoFocus onClick={lookAway}>{t("lookAway")}</Btn>
          </div>
        </div>
      )}

      {s.book && s.phase === "play" && (
        <KnowledgeBook
          key={s.book}
          op={s.book}
          lang={lang}
          state={s.pages[s.book]}
          picked={s.pick?.id ?? null}
          onPick={pick}
          onClose={lookAway}
          onDrop={() => dropBook(s.book!)}
        >
          {recall}
        </KnowledgeBook>
      )}

      {modal === "pigeon" && (
        <Win title={t("pigeon")} closeLabel={t("close")} wide onClose={closeModal}>
          <PigeonPost lang={lang} pigeons={s.pigeons} picked={s.pick?.id ?? null} onSend={send} onPick={pick}>
            {recall}
          </PigeonPost>
        </Win>
      )}

      {modal === "wiki" && (
        <Win title={t("wiki")} closeLabel={t("close")} wide onClose={closeModal}>
          <div className="wiki">
            <div className="wiki-tabs" role="tablist">
              {wiki.map((w, i) => (
                <Btn key={w.tab} silent role="tab" on={i === page} onClick={() => { sfx.tab(); setPage(i); }}>{w.tab}</Btn>
              ))}
            </div>
            <Scroll className="wiki-page grow" key={page}>
              <h3>{wiki[page].tab}</h3>
              {wiki[page].body.map((x) => <p key={x}>{x}</p>)}
              {wiki[page].sprites &&
                MODULE_NAMES.map((n) => (
                  <article key={n}>
                    <h4><Art rows={SPRITE_ART[n]} /> {NAMES[lang][n]}</h4>
                    <p>{INFO[lang][n]}</p>
                  </article>
                ))}
            </Scroll>
          </div>
        </Win>
      )}

      {modal === "setup" && (
        <Win title={t("setup")} closeLabel={t("close")} onClose={closeModal}>
          <Scroll className="setup grow">
            <div className="row">
              <span>{t("language")}</span>
              <span className="langs">
                <Btn on={lang === "en"} lang="en" onClick={() => setLang("en")}>English</Btn>
                <Btn on={lang === "zh"} lang="zh-Hant" onClick={() => setLang("zh")}>繁體中文</Btn>
              </span>
            </div>
            <div className="row"><span>{t("sound")}</span><Toggle label={t("sound")} on={t("on")} off={t("off")} value={soundOn} onChange={setSoundOn} /></div>
            <div className="row"><span>{t("volume")} {volume}</span><Slider label={t("volume")} value={volume} onChange={setVolume} /></div>
            <div className="row"><span>{t("walkSpeed")}</span><Stepper label={t("walkSpeed")} value={walk} min={1} max={3} onChange={setWalk} /></div>
            <div className="row"><span>{t("thinkSpeed")}</span><Stepper label={t("thinkSpeed")} value={think} min={1} max={3} onChange={setThink} /></div>
            <div className="row"><span>{t("invert")}</span><Toggle label={t("invert")} on={t("on")} off={t("off")} value={invert} onChange={setInvert} /></div>
          </Scroll>
        </Win>
      )}

      {s.phase !== "play" && (
        <div className="end">
          <div className="look-center" role="alertdialog" aria-label={t(s.phase === "over" ? "gameOver" : "levelClear")}>
            <Art rows={s.phase === "over" ? BROKEN : ESCAPED} n={4} />
            <h2>{t(s.phase === "over" ? "gameOver" : "levelClear")}</h2>
            <p>{s.phase === "over" ? t("kickedDoorEnd") : t("score", s.turn, s.steps)}</p>
            <Btn autoFocus onClick={restart}>{t(s.phase === "over" ? "tryAgain" : "playAgain")}</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

const BROKEN = [
  "XXXXXXXXXXXXXXXXXX",
  "X.......X........X",
  "X.XXXXX.X.XXXXXX.X",
  "X.XXXX..X..XXXXX.X",
  "X.XXXXX..X.XXXXX.X",
  "X.XXX...X..XXXXX.X",
  "X.XX..X...X..XXX.X",
  "X.XXX.......XXXX.X",
  "X.X.....X.....XX.X",
  "X.XXXX.....XXXXX.X",
  "X.XXX..X.X..XXXX.X",
  "X.XXX.XX.XX.X.XX.X",
  "X.XXXXXX.XXXXXXX.X",
  "X.XXXXXX.XXXXXXX.X",
  "XXXXXXXXXXXXXXXXXX",
];

const ESCAPED = [
  "XXXXXXXXXXXXXXXXXX",
  "X................X",
  "X......XXXX......X",
  "X.....XXXXXX.....X",
  "X.....X.XX.X.....X",
  "X.....XXXXXX.....X",
  "X......XXXX......X",
  "X....X..XX.......X",
  "X.....XXXXXX.....X",
  "X.......XX..X....X",
  "X.......XX.......X",
  "X......X..X......X",
  "X.....X....X.....X",
  "X....XX....XX....X",
  "X................X",
];
