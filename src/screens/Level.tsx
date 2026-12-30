import { useEffect, useRef, useState, type ReactNode } from "react";
import data from "../game/original.json";
import { spriteName, translate } from "../game/i18n";
import { M, type Msg } from "../game/msg";
import { clearRun, loadRun, saveRun } from "../game/run";
import { GAME_OVER_ART } from "../game/gameover";
import { playMusic, sfx, type Track } from "../game/audio";
import { joinWords } from "../game/words";
import { canonical, localize } from "../game/locale";
import { fromBase, type Ratio } from "../game/notation";
import { unmark } from "../game/mark";
import NumberBook, { newBasesPage, newFormatsPage } from "../ui/NumberBook";
import { MIND_LIMIT, OPS, abs, compute, format, parse, type Op } from "../game/num";
import { LEVELS, same, passage, type Cell } from "../game/levels";
import { DELTA, DROP_MARKS, drawScene, mapSize, type Dir } from "../game/render";
import { ask } from "../game/pigeon";
import type { Look } from "../game/cosmetics";
import type { Settings } from "../game/settings";
import Fit from "../ui/Fit";
import Hands from "../ui/scenes/Hands";
import Loft from "../ui/scenes/Loft";
import DoorArt from "../ui/scenes/DoorArt";
import Clip from "../ui/Clip";
import PixelText from "../ui/PixelText";
import Executor, { type Step } from "../ui/Executor";
import Book, { WikiBook, newPage, type PageState } from "../ui/Book";
import UnitBook, { newUnitPage } from "../ui/UnitBook";
import Typewriter from "../ui/Typewriter";
import Drawer, { Bitmap, DrawerView, blankSheet } from "../ui/Drawer";
import { Art, Btn, Icon, PickedText, Window, Words, cx } from "../ui/kit";
import { U } from "../ui/Units";
import Abacus, { ABACUS_ART, blankAbacus } from "../ui/Abacus";
import Postman, { type Letter } from "../ui/Postman";
import { fromModel, fromNotes } from "../game/postman";
import { justDragged, startDrag, unit } from "../ui/drag";

const SLOTS = 6;
/** Sprite uses allowed on every level after the introduction. */
const TRY_CAP = 30;
const PIGEONS = 2;
const WALK = [0.45, 0.7, 1.1];
const THINK = [900, 550, 250];
const MATH: Record<string, Op> = { Adder: "add", Subtractor: "sub", Multiplier: "mul", Divider: "div" };
const icons = data.icons as Record<string, string[]>;

type BookId = Op | "wiki" | "units" | "bases" | "formats";
type Loc = { at: "shelf" } | { at: "inv"; slot: number } | { at: "floor"; cell: Cell; armed: boolean; from: Loc };
type Item = { id: string; loc: Loc } & ({ kind: "book"; op: BookId } | { kind: "paper"; paper: "typed"; text: string } | { kind: "paper"; paper: "drawn"; pixels: boolean[] });
type View = null | { kind: "look"; text: string; id: string } | { kind: "book"; op: BookId } | { kind: "peek"; what: "typewriter" | "drawer" } | { kind: "paper"; id: string } | { kind: "pigeon" } | { kind: "typewriter" } | { kind: "drawer" } | { kind: "postman" } | { kind: "abacus" };
type Pigeon = { id: number; q: string; a: string; home: boolean; seen: boolean; left: number; landed: number; paper?: Extract<Item, { paper: "typed" }> };

const BOOK_BODY = [".XXXXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XXXXXXXXXXX.", "X..........X", ".XXXXXXXXXX."];
const GLOBE = ["..XXX..", ".X.X.X.", "X..X..X", "XXXXXXX", "X..X..X", ".X.X.X.", "..XXX.."];
const bookArt = (op: BookId) => {
  const [mark, left, top] = op === "wiki" ? [GLOBE, 3, 1] : [DROP_MARKS[op], 5, 2];
  return BOOK_BODY.map((r, y) => [...r].map((c, x) => (mark[y - top]?.[x - left] === "X" ? "." : c)).join(""));
};
const BOOKS = [...OPS, "units", "bases", "formats", "wiki"] as const;
const PAPER_ART = {
  typed: [".XXXXXXXX...", ".X......XX..", ".X......XXX.", ".X.XXXX...X.", ".X........X.", ".X.XXXXXX.X.", ".X........X.", ".X.XXXXX..X.", ".X........X.", ".X.XXX....X.", ".X........X.", ".XXXXXXXXXX."],
  drawn: [".XXXXXXXX...", ".X......XX..", ".X......XXX.", ".X........X.", ".X..XXXX..X.", ".X.X....X.X.", ".X.X.XX.X.X.", ".X.X....X.X.", ".X..XXXX..X.", ".X........X.", ".X........X.", ".XXXXXXXXXX."],
};

/** A name tag is one line; nudge it sideways if that would leave the stage. */
function keepTipInside(item: HTMLElement) {
  const tip = item.querySelector<HTMLElement>(".tip");
  if (!tip) return;
  tip.style.marginLeft = "0px";
  requestAnimationFrame(() => {
    const r = tip.getBoundingClientRect();
    if (!r.width) return;
    const box = item.closest(".stage")?.getBoundingClientRect() ?? { left: 0, right: window.innerWidth };
    const shift = r.left < box.left + 4 ? box.left + 4 - r.left : r.right > box.right - 4 ? box.right - 4 - r.right : 0;
    tip.style.marginLeft = `${shift / (r.width / tip.offsetWidth)}px`;
  });
}

const posOf = ([x, y]: Cell) => ({ px: 4 + x * 32 + 8, py: 4 + y * 32 + 9 });

type Props = {
  index: number;
  settings: Settings;
  look: Look;
  paused: boolean;
  onWin: (stats: { turns: number; steps: number }) => void;
  onRestart: () => void;
  onMenu: () => void;
  onSetup: () => void;
  layout: { wide: boolean; labels: boolean; titled: boolean; tight: boolean };
};

export default function LevelScreen(props: Props) {
  const level = LEVELS[props.index];
  const lang = props.settings.lang;
  const t = (k: string, ...a: (string | number)[]) => translate(lang, k, ...a);
  const [, setVersion] = useState(0);
  const redraw = () => setVersion((v) => v + 1);

  const fresh = () => ({
    cell: level.start,
    dir: "down" as Dir,
    ...posOf(level.start),
    walked: 0,
    steps: 0,
    turn: 0,
    mem: Array<string | null>(8).fill(null),
    marked: [] as number[],
    held: null as string | null,
    script: [] as Step[],
    nextId: 1,
    current: null as number | null,
    running: false,
    runId: 0,
    pigeons: [] as Pigeon[],
    toast: null as { id: number; msg: Msg } | null,
    on: { Mover: true, Feeler: true } as Record<string, boolean>,
    busy: null as string | null,
    act: null as "knock" | "kick" | null,
    actAt: 0,
    unlocked: false,
    view: null as View,
    picks: [] as { id: string; text: string }[],
    items: Object.fromEntries(BOOKS.map((op) => [op, { id: op, kind: "book", op, loc: { at: "shelf" } } as Item])) as Record<string, Item>,
    pages: { add: newPage(), sub: newPage(), mul: newPage(), div: newPage() } as Record<Op, PageState>,
    wiki: { spread: 0 },
    units: newUnitPage(),
    bases: newBasesPage(),
    formats: newFormatsPage(),
    typing: "",
    sketch: blankSheet(),
    abacus: blankAbacus(),
    letters: [] as Letter[],
    phase: "play" as "play" | "won" | "over",
    lost: "kick" as "kick" | "tries",
    ticker: null as { name?: string; msg: Msg } | null,
  });
  // pick the level up where it was left; anything that was mid-motion is at rest again
  const init = (): ReturnType<typeof fresh> => {
    const base = fresh();
    const saved = loadRun<ReturnType<typeof fresh>>(props.index);
    if (!saved || !Array.isArray(saved.cell) || saved.cell[0] >= level.w || saved.cell[1] >= level.h || !saved.items) return base;
    const now = performance.now();
    return {
      ...base,
      ...saved,
      // anything a save lacks comes from the fresh level
      on: { ...base.on, ...saved.on },
      items: { ...base.items, ...saved.items },
      pages: { ...base.pages, ...saved.pages },
      ...posOf(saved.cell),
      running: false,
      runId: 0,
      current: null,
      toast: null,
      busy: null,
      act: null,
      actAt: 0,
      view: null,
      picks: [],
      phase: "play",
      pigeons: (saved.pigeons ?? []).map((p) => ({ ...p, left: now, landed: -1e5 })),
    };
  };
  const state = useRef<ReturnType<typeof fresh> | null>(null);
  if (!state.current) state.current = init();
  const s = state.current;

  const live = useRef(props);
  live.current = props;
  const timers = useRef<number[]>([]);
  const aborts = useRef(new Set<AbortController>());
  const dead = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mapview = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const viewSize = useRef({ w: 0, h: 0 });
  const scale = useRef(2);
  const tap = useRef<{ x: number; y: number } | null>(null);
  const hovered = useRef<string | null>(null);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const say = (msg: Msg, name?: string) => { s.ticker = { msg, name }; };
  const deny = (msg: Msg, name?: string) => { say(msg, name); sfx.deny(); redraw(); };
  const feel = (msg: Msg) => { if (s.on.Feeler) say(msg, "Feeler"); };
  const setOut = (id: number | undefined, out: Msg) => {
    if (id !== undefined) s.script = s.script.map((st) => (st.id === id ? { ...st, out } : st));
  };
  const readOut = (st: Step) => st.out?.(lang) ?? null;

  const walking = () => {
    const to = posOf(s.cell);
    return s.px !== to.px || s.py !== to.py;
  };

  const ahead = () => {
    if (same(s.cell, level.door) && s.dir === "up") return s.unlocked ? "gap" : "door";
    if (same(s.cell, level.exit) && s.dir === "down") return "gap";
    const [dx, dy] = DELTA[s.dir];
    const to: Cell = [s.cell[0] + dx, s.cell[1] + dy];
    if (!passage(level, s.cell, to)) return "wall";
    if (same(to, level.typewriter)) return "typewriter";
    if (same(to, level.drawer)) return "drawer";
    if (same(to, level.postman)) return "postman";
    return "gap";
  };

  const open = (view: View) => {
    s.view = view;
    s.picks = [];
    redraw();
  };
  const closeView = () => {
    if (!s.view) return;
    sfx.paper();
    open(null);
  };
  const openPigeon = () => {
    if (s.phase !== "play") return;
    s.toast = null;
    s.pigeons.forEach((p) => p.home && (p.seen = true));
    sfx.paper();
    open({ kind: "pigeon" });
  };

  // ---------------------------------------------------------- walking
  const move = (dir: Dir) => {
    if (s.phase !== "play" || s.view) return;
    if (!s.on.Mover) return deny(M("noLegs"));
    if (walking()) return;
    const turned = s.dir !== dir;
    s.dir = dir;
    const front = ahead();
    if (front === "gap") {
      for (const it of Object.values(s.items)) if (it.loc.at === "floor") it.loc = { ...it.loc, armed: true };
      const [dx, dy] = DELTA[dir];
      s.cell = [s.cell[0] + dx, s.cell[1] + dy];
      s.steps++;
      sfx.step();
      later(sfx.step, 130);
      feel(M("floor"));
    } else {
      // walking into anything, stations included, does nothing
      if (turned) sfx.turn();
      if (s.on.Feeler) { sfx.bump(); feel(M("solid")); }
    }
    redraw();
  };

  // ---------------------------------------------------------- sprites
  const resolve = (name: string, front: string): Msg => {
    const marked = s.marked.filter((i) => s.mem[i] !== null);
    const free = s.mem.indexOf(null);
    const fill = (v: string) => (s.mem = s.mem.map((m, i) => (i === free ? v : m)));
    const fail = (key: string) => { sfx.deny(); return M(key); };
    const op = MATH[name];
    if (op) {
      const nums = marked.map((i) => parse(s.mem[i]!));
      if (nums.length !== 2 || nums.some((n) => n === null)) return fail("needTwo");
      const [a, b] = nums as bigint[];
      if (abs(a) > MIND_LIMIT || abs(b) > MIND_LIMIT) return fail("tooBig");
      const r = compute(op, a, b);
      if (!r) return fail("byZero");
      s.held = format(r.value);
      s.marked = [];
      sfx.add();
      return M("holding");
    }
    switch (name) {
      case "Looker": {
        sfx.look();
        const note = level.notes.find((n) => same(n.cell, s.cell) && (n.side ?? "up") === s.dir);
        const seen = ahead();
        if (seen === "typewriter" || seen === "drawer") {
          if (!s.view) open({ kind: "peek", what: seen });
          return M(seen === "typewriter" ? "aTypewriter" : "aDrawer");
        }
        if (seen === "postman") return M("seesPostman");
        if (s.dir === "up") {
          if (front === "door") {
            const text = level.doorText[lang === "zh" ? 1 : 0];
            if (!s.view) later(() => { sfx.paper(); }, 80);
            s.view = s.view ?? { kind: "look", text, id: "door" };
            return M("reads", text);
          }
        }
        if (note) {
          s.view = s.view ?? { kind: "look", text: note.text[lang === "zh" ? 1 : 0], id: `note${note.cell}` };
          later(sfx.paper, 80);
          return M("seesNote");
        }
        return M(front === "wall" ? "bricks" : "floor");
      }
      case "Interactor": {
        const seen = ahead();
        if (seen !== "typewriter" && seen !== "drawer" && seen !== "postman") return fail("nothingThere");
        sfx.open();
        open({ kind: seen });
        return M(seen === "typewriter" ? "aTypewriter" : seen === "drawer" ? "aDrawer" : "aPostman");
      }
      case "Rememberer": {
        if (!s.view || !s.picks.length) return fail("noInput");
        if (free < 0) return fail("memoryFull");
        const text = joinWords(s.picks.map((w) => w.text));
        fill(text);
        s.picks = [];
        sfx.remember();
        return M("held", text);
      }
      case "Forgetter": {
        if (!marked.length) return fail("noneMarked");
        s.mem = s.mem.map((m, i) => (marked.includes(i) ? null : m));
        s.marked = [];
        sfx.forget();
        return M("emptied", marked.length);
      }
      case "Retriever": {
        if (s.held === null) return fail("nothingHeld");
        if (free < 0) return fail("memoryFull");
        const v = s.held;
        fill(v);
        s.held = null;
        sfx.retrieve();
        return M("got", v);
      }
      case "Answerer": {
        if (!marked.length) return fail("noneMarked");
        const words = joinWords(marked.map((i) => s.mem[i]!));
        s.marked = [];
        sfx.say();
        if (front !== "door" || ahead() !== "door") return M("said", words);
        const norm = (v: string) => unmark(v).replace(/,/g, "").replace(/\s+/g, " ").trim().toLowerCase();
        if (level.answers.some((a) => norm(a) === norm(words))) {
          s.unlocked = true;
          later(sfx.door, 250);
          return M("doorOpen", words);
        }
        later(sfx.deny, 300);
        return M("doorShut", words);
      }
      case "Knocker":
        s.act = null;
        return M(front === "gap" ? "knockedAir" : "knocked");
      case "Kicker":
        s.act = null;
        if (front === "door") {
          s.phase = "over";
          s.lost = "kick";
          s.view = null;
          later(sfx.gameOver, 350);
          return M("kickedDoor");
        }
        return M(front === "gap" ? "kickedAir" : "kicked");
      default:
        return M("noLegs");
    }
  };

  const capped = level.id > 1;
  const spent = () => capped && s.turn >= TRY_CAP;
  // out of tries: over, unless the door is open and the legs still work
  const checkTries = () => {
    if (!spent() || (s.unlocked && s.on.Mover)) return;
    later(() => {
      if (s.phase !== "play") return;
      s.phase = "over";
      s.lost = "tries";
      s.view = null;
      sfx.gameOver();
      redraw();
    }, 900);
  };

  const use = (name: string, stepId?: number) => {
    if (s.phase !== "play") return;
    if (name === "Mover" || name === "Feeler") {
      if (s.on[name]) {
        setOut(stepId, M("alreadyRunning"));
        return deny(M("alreadyRunning"), name);
      }
      if (spent()) return deny(M("outOfTries"), name);
      s.on = { ...s.on, [name]: true };
      s.turn++;
      checkTries();
      setOut(stepId, M("running"));
      say(M("running"), name);
      sfx.snap();
      return redraw();
    }
    if (s.busy) return deny(M("busy", M("@sprite", s.busy ?? name)));
    if (spent()) return deny(M("outOfTries"), name);
    s.busy = name;
    s.turn++;
    setOut(stepId, M("noLegs"));
    say(M("noLegs"), name);
    sfx.run();
    const front = ahead();
    let delay = THINK[live.current.settings.think - 1];
    if (name === "Knocker" || name === "Kicker") {
      s.act = name === "Knocker" ? "knock" : "kick";
      s.actAt = performance.now();
      delay = name === "Kicker" && front === "door" ? 700 : 450;
      if (front === "gap") sfx.swish();
      else if (name === "Knocker") (front === "door" ? sfx.knockDoor : sfx.knockWall)();
      else (front === "door" ? sfx.kickDoor : sfx.kickWall)();
    }
    later(() => {
      const out = resolve(name, front);
      setOut(stepId, out);
      s.busy = null;
      say(out, name);
      checkTries();
      redraw();
    }, delay);
    redraw();
  };

  // ---------------------------------------------------------- script
  const add = (name: string, at?: number) => {
    const step: Step = { id: s.nextId++, name, dir: s.dir, out: null };
    const i = at ?? s.script.length;
    s.script = [...s.script.slice(0, i), step, ...s.script.slice(i)];
    sfx.snap();
    redraw();
  };
  const moveStep = (id: number, at: number) => {
    const from = s.script.findIndex((st) => st.id === id);
    if (from < 0) return;
    const rest = s.script.filter((st) => st.id !== id);
    rest.splice(Math.max(0, at > from ? at - 1 : at), 0, s.script[from]);
    s.script = rest;
    sfx.snap();
    redraw();
  };
  const useStep = (id: number) => {
    const step = s.script.find((st) => st.id === id);
    if (!step || s.phase !== "play") return;
    if (step.name === "Mover") {
      s.on = { ...s.on, Mover: true };
      if (s.view) return;
      const before = s.cell;
      move(step.dir);
      setOut(id, M(s.cell !== before ? (s.on.Feeler ? "floor" : "running") : s.on.Feeler ? "solid" : "noLegs"));
      return redraw();
    }
    if (step.name === "Feeler" && s.on.Feeler) {
      const msg = M(ahead() === "gap" ? "floor" : "solid");
      setOut(id, msg);
      say(msg, "Feeler");
      sfx.click();
      return redraw();
    }
    use(step.name, id);
  };
  const exec = useRef(useStep);
  exec.current = useStep;
  const wait = (ms: number) => new Promise<void>((r) => later(r, ms));
  const stopRun = () => {
    s.runId++;
    s.running = false;
    s.current = null;
    sfx.down();
    redraw();
  };
  const runScript = async () => {
    if (s.phase !== "play") return;
    const id = ++s.runId;
    s.running = true;
    sfx.run();
    redraw();
    const alive = () => !dead.current && s.runId === id && s.phase === "play";
    const settle = async () => {
      while (alive() && (s.busy || s.view || live.current.paused || walking())) await wait(80);
    };
    for (const stepId of s.script.map((st) => st.id)) {
      await settle();
      if (!alive()) break;
      if (!s.script.some((st) => st.id === stepId)) continue;
      s.current = stepId;
      exec.current(stepId);
      redraw();
      await wait(260);
      await settle();
    }
    if (s.runId === id) {
      s.running = false;
      s.current = null;
      redraw();
    }
  };

  // ---------------------------------------------------------- items
  const itemAt = (slot: number) => Object.values(s.items).find((i) => i.loc.at === "inv" && i.loc.slot === slot);
  const freeSlot = () => Array.from({ length: SLOTS }, (_, i) => i).find((i) => !itemAt(i));
  const itemName = (i: Item): Msg => (i.kind === "book" ? (i.op === "wiki" ? M("wiki") : M("@book", i.op)) : M(i.paper === "typed" ? "typedPaper" : "drawnPaper"));
  const itemArt = (i: Item) => (i.kind === "book" ? bookArt(i.op) : PAPER_ART[i.paper]);

  const dropItem = (id: string) => {
    const it = s.items[id];
    if (!it || s.phase !== "play" || it.loc.at === "floor") return;
    it.loc = { at: "floor", cell: s.cell, armed: false, from: it.loc };
    if ((s.view?.kind === "book" && s.view.op === id) || (s.view?.kind === "paper" && s.view.id === id)) s.view = null;
    hovered.current = null;
    say(M("dropped", itemName(it)));
    sfx.drop();
    redraw();
  };
  const putItem = (id: string, loc: Loc) => {
    const it = s.items[id];
    if (!it || it.loc.at === "floor") return;
    if (loc.at === "inv") {
      const other = itemAt(loc.slot);
      if (other && other !== it) return sfx.deny();
    }
    it.loc = loc;
    sfx.snap();
    redraw();
  };
  const openItem = (it: Item) => {
    if (s.phase !== "play") return;
    sfx.paper();
    open(it.kind === "book" ? { kind: "book", op: it.op } : { kind: "paper", id: it.id });
  };

  const takePaper = (paper: "typed" | "drawn") => {
    const slot = freeSlot();
    if (slot === undefined) return deny(M("noRoom"));
    if (paper === "typed" ? !s.typing.trim() : !s.sketch.some(Boolean)) return deny(M("blank"));
    const id = `paper${s.nextId++}`;
    const loc: Loc = { at: "inv", slot };
    s.items[id] = paper === "typed" ? { id, loc, kind: "paper", paper, text: s.typing.trim() } : { id, loc, kind: "paper", paper, pixels: s.sketch };
    if (paper === "typed") { s.typing = ""; sfx.carriage(); }
    else s.sketch = blankSheet();
    later(sfx.pickup, 200);
    say(M("paperTaken", itemName(s.items[id])));
    s.view = null;
    s.picks = [];
    redraw();
  };
  const tear = (id: string) => {
    delete s.items[id];
    sfx.tear();
    open(null);
  };

  // ---------------------------------------------------------- pigeons
  const sendPigeon = (paperId: string) => {
    const paper = s.items[paperId];
    if (!paper || paper.kind !== "paper" || paper.paper !== "typed") return;
    if (s.pigeons.length >= PIGEONS) return deny(M("pigeonLost"));
    const q = Array.from(paper.text).slice(0, 50).join("");
    const bird: Pigeon = { id: s.nextId++, q, a: "", home: false, seen: false, left: performance.now(), landed: 0, paper };
    delete s.items[paperId];
    s.pigeons = [...s.pigeons, bird];
    say(M("pigeonSent"));
    sfx.swish();
    open(null);
    fly(bird);
  };
  const fly = (bird: Pigeon) => {
    const ctl = new AbortController();
    aborts.current.add(ctl);
    const toast = (msg: Msg) => {
      const id = s.nextId++;
      s.toast = { id, msg };
      later(() => { if (s.toast?.id === id) { s.toast = null; redraw(); } }, 5000);
    };
    Promise.all([ask(canonical(bird.q), ctl.signal), new Promise((r) => later(() => r(null), 2800))])
      .then(([res]) => {
        if (dead.current || ctl.signal.aborted) return;
        if ("answer" in res) {
          Object.assign(bird, { a: res.answer, home: true, landed: performance.now(), seen: s.view?.kind === "pigeon" });
          say(M("pigeonLanded"));
          toast(M("pigeonLanded"));
          sfx.retrieve();
        } else {
          s.pigeons = s.pigeons.filter((p) => p !== bird);
          const msg = M(res.fail === "declined" ? "pigeonDeclined" : "pigeonLost");
          // the paper comes back with the empty-handed pigeon
          const paper = bird.paper;
          if (paper) {
            const slot = freeSlot();
            s.items[paper.id] = { ...paper, loc: slot === undefined ? { at: "floor", cell: s.cell, armed: false, from: { at: "shelf" } } : { at: "inv", slot } };
          }
          say(msg);
          toast(msg);
          sfx.deny();
        }
        redraw();
      })
      .catch(() => {})
      .finally(() => aborts.current.delete(ctl));
  };

  // ---------------------------------------------------------- the Postman
  const reply = (letter: Letter) => {
    const ctl = new AbortController();
    aborts.current.add(ctl);
    const asked = canonical(letter.q);
    const noted = fromNotes(asked, level, { unlocked: s.unlocked });
    const answer = noted
      ? Promise.resolve(noted)
      : fromModel(asked, level, live.current.settings.lang === "zh", ctl.signal);
    Promise.all([answer, new Promise((r) => later(() => r(null), THINK[live.current.settings.think - 1]))])
      .then(([a]) => {
        if (dead.current || ctl.signal.aborted) return;
        s.letters = s.letters.map((l) => (l.id === letter.id ? { ...l, a } : l));
        sfx.paper();
        redraw();
      })
      .catch(() => {})
      .finally(() => aborts.current.delete(ctl));
  };
  const handIn = (paperId: string) => {
    const paper = s.items[paperId];
    if (!paper || paper.kind !== "paper" || paper.paper !== "typed") return;
    if (s.letters.some((l) => !l.a)) return deny(M("postBusy"));
    const letter: Letter = { id: s.nextId++, q: paper.text, a: null };
    delete s.items[paperId];
    s.letters = [...s.letters.slice(-3), letter];
    s.picks = [];
    say(M("handedIn"));
    sfx.paper();
    redraw();
    reply(letter);
  };
  const replyRef = useRef(reply);
  replyRef.current = reply;

  // ---------------------------------------------------------- memory
  const toggleMark = (i: number) => {
    if (s.mem[i] === null) return;
    const on = s.marked.includes(i);
    s.marked = on ? s.marked.filter((m) => m !== i) : [...s.marked, i];
    (on ? sfx.down : sfx.up)();
    redraw();
  };
  // one press toggles the word alone; a double press (whole) takes the entire token
  const pick = (id: string, text: string, whole?: boolean) => {
    const has = s.picks.some((w) => w.id === id);
    if (whole && has) s.picks = s.picks.map((w) => (w.id === id ? { id, text } : w));
    else s.picks = has ? s.picks.filter((w) => w.id !== id) : [...s.picks, { id, text }];
    redraw();
  };
  const turnTo = (op: Op) => {
    const nums = s.marked.map((i) => (s.mem[i] === null ? null : parse(s.mem[i]!))).filter((n): n is bigint => n !== null);
    if (nums.length !== 2) return deny(M("needMarks"));
    const [a, b] = nums;
    const page = s.pages[op];
    const one = 10000000000n;
    Object.assign(page, { stepA: a || one, row: a ? 1n : 0n, stepB: b || one, entry: b ? 1n : 0n });
    sfx.paper();
    later(sfx.paper, 120);
    say(M("turned"));
    redraw();
  };

  // the units book needs only the number to start from
  const turnUnitsTo = () => {
    const n = s.marked.map((i) => (s.mem[i] === null ? null : parse(s.mem[i]!))).find((v): v is bigint => v !== null && v !== undefined);
    if (n === undefined) return deny(M("needMark"));
    Object.assign(s.units, { stepA: n || 10000000000n, row: n ? 1n : 0n });
    sfx.paper();
    later(sfx.paper, 120);
    say(M("turned"));
    redraw();
  };

  // the bases book reads the number in its own base, or in the one written after it, as in "10 (16)"
  const turnBasesTo = () => {
    for (const i of s.marked) {
      const text = unmark(s.mem[i] ?? "").replace(/,/g, "").trim();
      const named = /^(.*?)\s*[(（](\d+)[)）]$/.exec(text);
      const base = named ? Number(named[2]) : s.bases.from;
      const n = base >= 1 && base <= 64 ? fromBase(named ? named[1] : text, base) : null;
      if (n) return turnNumberTo(s.bases, n, base);
    }
    deny(M("needMark"));
  };
  const turnFormatsTo = () => {
    const n = s.marked.map((i) => parse(s.mem[i] ?? "")).find((v): v is bigint => v !== null);
    if (n === undefined) return deny(M("needMark"));
    turnNumberTo(s.formats, [n, 10000000000n], 10);
  };
  const turnNumberTo = (page: typeof s.bases, [num, den]: Ratio, from: number) => {
    Object.assign(page, { from, num: num || 1n, den: num ? den : 1n, row: num ? 1n : 0n });
    sfx.paper();
    later(sfx.paper, 120);
    say(M("turned"));
    redraw();
  };

  // ---------------------------------------------------------- saving
  const discard = useRef(false);
  const persist = () => {
    if (discard.current) return;
    if (s.phase !== "play") clearRun(props.index);
    else if (!s.busy) saveRun(props.index, s); // mid-action: keep the save from just before it
  };
  const saver = useRef(persist);
  saver.current = persist;
  useEffect(() => saver.current());
  useEffect(() => {
    // turning a book page does not redraw the level, so save on the way out too
    const save = () => saver.current();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, []);
  const restart = () => {
    discard.current = true;
    clearRun(props.index);
    props.onRestart();
  };
  const flyRef = useRef(fly);
  flyRef.current = fly;

  // ---------------------------------------------------------- effects
  const api = useRef({ move, closeView, dropItem, deny });
  api.current = { move, closeView, dropItem, deny };

  useEffect(() => {
    dead.current = false;
    playMusic(`l${level.id}` as Track);
    // pigeons that were still out when the game closed set off again
    state.current!.pigeons.filter((p) => !p.home).forEach((p) => flyRef.current(p));
    state.current!.letters.filter((l) => !l.a).forEach((l) => replyRef.current(l));
    return () => {
      dead.current = true;
      timers.current.forEach(clearTimeout);
      aborts.current.forEach((a) => a.abort());
    };
  }, [level]);

  useEffect(() => {
    const keys: Record<string, Dir> = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", w: "up", s: "down", a: "left", d: "right" };
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || live.current.paused) return;
      if (e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") return api.current.closeView();
      const k = e.key.toLowerCase();
      const view = state.current!.view;
      if (k === "q" && !e.repeat) {
        if (view?.kind === "book") api.current.dropItem(view.op);
        else if (view?.kind === "paper") api.current.dropItem(view.id);
        else if (hovered.current) api.current.dropItem(hovered.current);
        return;
      }
      if (keys[k] && !view) {
        e.preventDefault();
        api.current.move(keys[k]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const el = mapview.current!;
    const ro = new ResizeObserver(() => (viewSize.current = { w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const size = mapSize(level);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let wonAt = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const s = state.current!;
      const dt = Math.min(3, (now - last) / (1000 / 60));
      last = now;
      const to = posOf(s.cell);
      const speed = WALK[live.current.settings.walk - 1] * dt;
      const toward = (a: number, b: number) => (Math.abs(b - a) <= speed ? b : a + Math.sign(b - a) * speed);
      const moving = s.px !== to.px || s.py !== to.py;
      if (moving) {
        s.px = toward(s.px, to.px);
        s.py = toward(s.py, to.py);
        s.walked += speed;
      } else if (s.phase === "play") {
        for (const it of Object.values(s.items)) {
          if (it.loc.at !== "floor" || !it.loc.armed || !same(it.loc.cell, s.cell)) continue;
          let back: Loc = it.loc.from;
          const taken = (slot: number) => Object.values(s.items).some((o) => o.loc.at === "inv" && o.loc.slot === slot);
          if (back.at === "inv" && taken(back.slot)) {
            const free = [0, 1, 2, 3, 4, 5].find((n) => !taken(n));
            if (free === undefined) {
              if (it.kind !== "book") continue;
              back = { at: "shelf" };
            } else back = { at: "inv", slot: free };
          }
          if (back.at === "shelf" && it.kind !== "book") {
            const free = [0, 1, 2, 3, 4, 5].find((n) => !taken(n));
            if (free === undefined) continue;
            back = { at: "inv", slot: free };
          }
          it.loc = back;
          s.ticker = { msg: M("pickedUp", itemName(it)) };
          sfx.pickup();
          redraw();
        }
        if (same(s.cell, level.exit)) {
          s.phase = "won";
          s.view = null;
          wonAt = now;
          sfx.win();
          redraw();
        }
      }
      if (s.phase === "won" && wonAt && now - wonAt > 1100) {
        wonAt = 0;
        live.current.onWin({ turns: s.turn, steps: s.steps });
      }

      // one map pixel is one font pixel
      const dpr = window.devicePixelRatio || 1;
      const { w: vw, h: vh } = viewSize.current;
      const sc = unit;
      scale.current = sc;
      const c = canvas.current;
      if (c && screen.current) {
        c.style.width = `${size.w * sc}px`;
        c.style.height = `${size.h * sc}px`;
        const axis = (view: number, game: number, focus: number) => {
          const total = game * sc + 4 * unit;
          const v = total <= view ? (view - total) / 2 : Math.min(0, Math.max(view - total, view / 2 - (focus * sc + 2 * unit)));
          return Math.round(v * dpr) / dpr;
        };
        screen.current.style.transform = `translate(${axis(vw, size.w, s.px + 8)}px, ${axis(vh, size.h, s.py + 10)}px)`;
      }
      const g = c?.getContext("2d");
      if (!g || (s.view && s.view.kind !== "pigeon")) return;
      const bob = !moving && Math.floor(now / 600) % 2 ? 1 : 0;
      const birds = s.pigeons.flatMap((p, i) => {
        const side = i ? 1 : -1;
        const perch = { x: Math.round(s.px) + (i ? 9 : -2) + side * 3, y: Math.round(s.py) + 4 + bob };
        const progress = (now - (p.home ? p.landed : p.left)) / 1500;
        if (progress >= 1) return p.home ? [{ ...perch, frame: 0, flip: i === 1 }] : [];
        const f = p.home ? 1 - progress : progress;
        return [{
          x: Math.round(perch.x + side * f * 130),
          y: Math.round(perch.y - f * (perch.y + 16) - Math.sin(f * Math.PI) * 18),
          frame: Math.floor(now / 110) % 2 ? 1 : 2,
          flip: p.home ? side > 0 : side < 0,
        }];
      });
      drawScene(g, {
        level,
        x: Math.round(s.px),
        y: Math.round(s.py),
        dir: s.dir,
        frame: moving ? [1, 0, 2, 0][Math.floor(s.walked / 7) % 4] : 0,
        bob,
        look: live.current.look,
        act: s.act && now - s.actAt < 320 ? s.act : null,
        open: s.unlocked,
        shake: s.act === "kick" && now - s.actAt < 300 ? (Math.floor(now / 40) % 2 ? 2 : -2) : 0,
        drops: Object.values(s.items).flatMap((it) => (it.loc.at === "floor" ? [{ cell: it.loc.cell, mark: DROP_MARKS[it.kind === "book" ? it.op : it.paper] }] : [])),
        birds,
        time: now,
      });
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [level, size.w, size.h]);

  // ---------------------------------------------------------- pieces
  // the controls may take whatever the map does not need
  const hudRoom = (box: HTMLElement) => {
    const stage = box.parentElement!;
    const map = Math.max(90 * unit, stage.clientHeight * (props.layout.wide ? 0.4 : 0.3));
    return stage.clientHeight - map - 4 * unit;
  };
  const onMapUp = (e: React.PointerEvent) => {
    const from = tap.current;
    tap.current = null;
    if (!from || !canvas.current) return;
    let dx = e.clientX - from.x;
    let dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < 16) {
      const r = canvas.current.getBoundingClientRect();
      dx = (e.clientX - r.left) / scale.current - (s.px + 8);
      dy = (e.clientY - r.top) / scale.current - (s.py + 10);
      if (Math.hypot(dx, dy) < 12) {
        if (s.pigeons.some((p) => p.home)) openPigeon();
        return;
      }
    }
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  const itemButton = (it: Item) => (
    <button
      type="button"
      className="item"
      aria-label={itemName(it)(lang)}
      onPointerEnter={(e) => { hovered.current = it.id; keepTipInside(e.currentTarget); }}
      onFocus={(e) => keepTipInside(e.currentTarget)}
      onPointerLeave={() => (hovered.current = null)}
      onPointerDown={(e) =>
        startDrag(e, {
          ghost: () => {
            const el = document.createElement("div");
            el.className = "item-ghost";
            el.innerHTML = document.querySelector(`[data-item="${it.id}"]`)?.innerHTML ?? "";
            return el;
          },
          drop: (target) => {
            if (target === "map") dropItem(it.id);
            else if (target?.startsWith("inv:")) putItem(it.id, { at: "inv", slot: Number(target.slice(4)) });
            else if (target === "shelf" && it.kind === "book") putItem(it.id, { at: "shelf" });
          },
        })
      }
      onClick={() => !justDragged() && openItem(it)}
    >
      <span data-item={it.id}><Art rows={itemArt(it)} /></span>
      <span className="tip">{itemName(it)(lang)}</span>
    </button>
  );

  const ticker = (
    <p className="ticker" aria-live="polite">
      {s.ticker ? <U text={`${s.ticker.name ? `${spriteName(lang, s.ticker.name)} > ` : ""}${localize(s.ticker.msg(lang))}`} quoting={s.mem.flatMap((m) => (m === null ? [] : [localize(m)]))} /> : "_"}
    </p>
  );
  // `clip` cuts long entries to one line, as shown in the level view
  const memory = (clip: boolean) => (
    <div className="memory" role="group" aria-label={t("memory")}>
      <span className={cx("mind", s.held !== null && "has")}>{t("mind")} {s.held === null ? "-" : "?"}</span>
      <div className="slots">
        {s.mem.map((raw, i) => {
          const v = raw === null ? null : localize(raw);
          const order = s.marked.filter((m) => s.mem[m] !== null).indexOf(i);
          // a long entry takes a wider slot (Chinese glyphs count double)
          const length = v === null ? 0 : [...v].reduce((n, c) => n + (c > "\u2e7f" ? 2 : 1), 0);
          return (
            <button type="button" key={i} data-size={clip ? undefined : length > 22 ? "full" : length > 6 ? "wide" : undefined} className={cx("slot", v !== null && "full", order >= 0 && "marked")} title={v ?? undefined} aria-pressed={order >= 0} aria-label={`${t("slot")} ${i + 1} ${v ?? t("empty")}`} onClick={() => toggleMark(i)}>
              {v !== null && clip ? <Clip text={v} /> : <span><U text={v ?? "-"} /></span>}
              {order >= 0 && <b>{order + 1}</b>}
            </button>
          );
        })}
      </div>
    </div>
  );
  const recall = (
    <div className="recall">
      {ticker}
      {memory(false)}
      <div className="row center">
        <span className="pick-now">{s.picks.length ? <U text={t("picked", localize(joinWords(s.picks.map((w) => w.text))))} quoting={[localize(joinWords(s.picks.map((w) => w.text)))]} /> : ""}</span>
        <Btn silent disabled={!s.picks.length || !!s.busy} onClick={() => use("Rememberer")}>
          <Art rows={icons.Rememberer} />
          {t("remember")}
        </Btn>
      </div>
    </div>
  );

  const birdsLeft = PIGEONS - s.pigeons.length;
  const unread = s.pigeons.filter((p) => p.home && !p.seen).length;
  const typedPapers = Object.values(s.items).filter((i): i is Extract<Item, { paper: "typed" }> => i.kind === "paper" && i.paper === "typed" && i.loc.at === "inv");
  const picked = s.picks.map((w) => w.id);
  const view = s.view;

  let overlay: ReactNode = null;
  if (view?.kind === "look")
    overlay = (
      <div className="veil look bricks-wall">
        <Fit className="fill">
        <div className="look-center" role="dialog" aria-modal="true">
          {view.id === "door" && <DoorArt />}
          <div className="paper">
            <i className="pin" />
            <Words text={view.text} id={view.id} picked={picked} onPick={pick} />
          </div>
          {recall}
          <Btn silent autoFocus onClick={closeView}>{t("lookAway")}</Btn>
        </div>
        </Fit>
      </div>
    );
  else if (view?.kind === "book" && view.op === "wiki")
    overlay = (
      <WikiBook lang={lang} state={s.wiki} picked={picked} onPick={pick} onClose={closeView} onDrop={() => dropItem("wiki")}>
        {recall}
      </WikiBook>
    );
  else if (view?.kind === "book" && view.op === "units")
    overlay = (
      <UnitBook lang={lang} state={s.units} picked={picked} onPick={pick} onClose={closeView} onDrop={() => dropItem("units")} onTurnTo={turnUnitsTo}>
        {recall}
      </UnitBook>
    );
  else if (view?.kind === "book" && (view.op === "bases" || view.op === "formats")) {
    const kind = view.op;
    overlay = (
      <NumberBook key={kind} kind={kind} lang={lang} state={s[kind]} picked={picked} onPick={pick} onClose={closeView} onDrop={() => dropItem(kind)} onTurnTo={kind === "bases" ? turnBasesTo : turnFormatsTo}>
        {recall}
      </NumberBook>
    );
  } else if (view?.kind === "book") {
    const op = view.op as Op;
    overlay = (
      <Book key={op} op={op} lang={lang} state={s.pages[op]} picked={picked} onPick={pick} onClose={closeView} onDrop={() => dropItem(op)} onTurnTo={() => turnTo(op)}>
        {recall}
      </Book>
    );
  } else if (view?.kind === "peek")
    overlay =
      view.what === "drawer" ? (
        <DrawerView lang={lang} pixels={s.sketch} onClose={closeView} />
      ) : (
        <Typewriter readOnly lang={lang} text={s.typing} picked={picked} onText={() => {}} onPick={pick} onTake={() => {}} onClose={closeView}>
          {recall}
        </Typewriter>
      );
  else if (view?.kind === "typewriter")
    overlay = (
      <Typewriter lang={lang} text={s.typing} picked={picked} onText={(v) => { s.typing = v; s.picks = s.picks.filter((w) => !w.id.startsWith("typing")); redraw(); }} onPick={pick} onTake={() => takePaper("typed")} onClose={closeView}>
        {recall}
      </Typewriter>
    );
  else if (view?.kind === "postman")
    overlay = (
      <Postman lang={lang} look={props.look} letters={s.letters} papers={typedPapers} picked={picked} onPick={pick} onHand={handIn} onClose={closeView}>
        {recall}
      </Postman>
    );
  else if (view?.kind === "abacus")
    overlay = (
      <Abacus lang={lang} beads={s.abacus} picked={picked} onPick={pick} onClose={closeView}
        onChange={(beads) => { s.abacus = beads; s.picks = s.picks.filter((w) => !w.id.startsWith("abacus")); redraw(); }}>
        {recall}
      </Abacus>
    );
  else if (view?.kind === "drawer")
    overlay = <Drawer lang={lang} pixels={s.sketch} onChange={(p) => { s.sketch = p; redraw(); }} onTake={() => takePaper("drawn")} onClose={closeView} />;
  else if (view?.kind === "paper" && s.items[view.id]) {
    const it = s.items[view.id];
    if (it.kind === "paper")
      overlay = (
        <Window title={itemName(it)(lang)} onClose={closeView} station>
          <div className="scroll grow">
            <div className="station">
              <div className="paper held">
                {it.paper === "typed" ? <Words typed text={it.text} id={it.id} picked={picked} onPick={pick} /> : <Bitmap pixels={it.pixels} className="drawing" />}
                <Hands />
              </div>
              <div className="row center">
                <Btn silent onClick={() => dropItem(it.id)}>{t("dropIt")}</Btn>
                <Btn silent onClick={() => tear(it.id)}>{t("tear")}</Btn>
                {it.paper === "typed" && birdsLeft > 0 && (
                  <Btn silent onClick={() => sendPigeon(it.id)}><Icon name="pigeon" />{t("sendThis")}</Btn>
                )}
              </div>
              {it.paper === "typed" && recall}
            </div>
          </div>
        </Window>
      );
  } else if (view?.kind === "pigeon")
    overlay = (
      <Window title={t("pigeon")} onClose={closeView} wide station>
        <div className="scroll grow">
          <div className="station">
            <div className="encounter">
              <Loft home={birdsLeft} total={PIGEONS} away={s.pigeons.some((p) => !p.home)} label={`${birdsLeft}/${PIGEONS}`} />
            </div>
            {birdsLeft > 0 &&
              (typedPapers.length ? (
                typedPapers.map((p) => (
                  <div className="card row" key={p.id}>
                    <span className="wrap"><U text={`“${p.text.slice(0, 50)}”`} /></span>
                    <Btn silent onClick={() => sendPigeon(p.id)}>{t("sendThis")}</Btn>
                  </div>
                ))
              ) : (
                <p className="card center-text">{t("givePaper")}</p>
              ))}
            {s.pigeons.map((p) => (
              <article className="card" key={p.id}>
                <p className="letter-q"><U text={p.q} /></p>
                {p.home ? <Words keepYears text={p.a} id={`pigeon${p.id}`} picked={picked} onPick={pick} /> : <p className="flying center-text" role="status">{t("flying")}...</p>}
              </article>
            ))}
            {recall}
          </div>
        </div>
      </Window>
    );

  return (
    <div className={cx("game", props.layout.wide ? "wide" : "stack", props.layout.tight && "tight")}>
      <header className="top">
        {props.layout.titled && <h1>{t("title")}</h1>}
        <span className="turn"><span>{localize(t("level", level.id))}</span><span>{localize(capped ? t("tries", s.turn, TRY_CAP) : `${t("turn")} ${String(s.turn).padStart(3, "0")}`)}</span></span>
        <nav>
          <Btn aria-label={t("menu")} onClick={props.onMenu}><Icon name="home" />{props.layout.labels && t("menu")}</Btn>
          <Btn aria-label={t("setup")} onClick={props.onSetup}><Icon name="gear" />{props.layout.labels && t("setup")}</Btn>
          <Btn aria-label={t("restart")} onClick={restart}><Icon name="again" />{props.layout.labels && t("restart")}</Btn>
        </nav>
      </header>
      <div className="board">
        <main className="stage">
          <div className="mapview" ref={mapview} data-drop="map" onPointerDown={(e) => (tap.current = { x: e.clientX, y: e.clientY })} onPointerUp={onMapUp}>
            <div className="screen" ref={screen}>
              <canvas ref={canvas} width={size.w} height={size.h} className="pixelated" role="img" aria-label={level.name[lang === "zh" ? 1 : 0]} />
            </div>
          </div>
          <Fit className="hud" room={hudRoom}>
          {(!props.layout.wide || window.matchMedia("(pointer: coarse)").matches) && (
            <div className="pad">
              {(["left", "up", "down", "right"] as Dir[]).map((d) => (
                <Btn silent key={d} aria-label={`${t("walk")} ${t(d)}`} onClick={() => move(d)}><Icon name={d} /></Btn>
              ))}
            </div>
          )}
          {ticker}
          {memory(true)}
          <div className="toolbar">
            <section className="group">
              <h2>{t("books")}</h2>
              <div className="cells">
                {BOOKS.map((op) => (
                  <div key={op} className={cx("cell", s.items[op].loc.at !== "shelf" && "ghosted")} data-drop="shelf">
                    {s.items[op].loc.at === "shelf" ? itemButton(s.items[op]) : <Art rows={bookArt(op)} />}
                  </div>
                ))}
              </div>
            </section>
            <section className="group">
              <h2>{t("inventory")}</h2>
              <div className="cells">
                <div className="cell fixed">
                  <button type="button" className="item" aria-label={t("abacus")} onPointerEnter={(e) => keepTipInside(e.currentTarget)} onFocus={(e) => keepTipInside(e.currentTarget)}
                    onClick={() => { if (s.phase !== "play") return; sfx.paper(); open({ kind: "abacus" }); }}>
                    <Art rows={ABACUS_ART} />
                    <span className="tip">{t("abacus")}</span>
                  </button>
                </div>
                {Array.from({ length: SLOTS }, (_, i) => {
                  const it = itemAt(i);
                  return (
                    <div key={i} className="cell" data-drop={`inv:${i}`} aria-label={`${t("inventory")} ${i + 1}`}>
                      {it && itemButton(it)}
                    </div>
                  );
                })}
              </div>
            </section>
            <section className="group">
              <h2>{t("pigeonShort")}</h2>
              <Btn silent className={unread > 0 ? "news" : ""} aria-label={t("pigeon")} onClick={openPigeon}>
                <Icon name="pigeon" />
                <span>{birdsLeft}/{PIGEONS}</span>
              </Btn>
            </section>
          </div>
          </Fit>
        </main>
        <Executor
          lang={lang}
          script={s.script}
          current={s.current}
          running={s.running}
          busy={s.busy}
          on={s.on}
          say={readOut}
          onUse={(n) => use(n)}
          onAdd={add}
          onMove={moveStep}
          onRemove={(id) => { s.script = s.script.filter((st) => st.id !== id); sfx.trash(); redraw(); }}
          onTurn={(id) => {
            const order: Dir[] = ["up", "right", "down", "left"];
            s.script = s.script.map((st) => (st.id === id ? { ...st, dir: order[(order.indexOf(st.dir) + 1) % 4], out: null } : st));
            redraw();
          }}
          onUseBlock={(id) => !s.running && useStep(id)}
          onRun={runScript}
          onStop={stopRun}
          onClear={() => { stopRun(); s.script = []; sfx.trash(); redraw(); }}
          onHalt={(n) => { s.on = { ...s.on, [n]: false }; say(M("removed"), n); sfx.forget(); checkTries(); redraw(); }}
        />
      </div>
      {s.toast && (
        <button type="button" className="toast" role="status" onClick={openPigeon}>
          <Icon name="pigeon" />
          <span><U text={s.toast.msg(lang)} /></span>
        </button>
      )}
      {s.phase === "play" && <PickedText.Provider value={Object.fromEntries(s.picks.map((w) => [w.id, w.text]))}>{overlay}</PickedText.Provider>}
      {s.phase === "over" && (
        <div className="end">
          <Fit className="fill">
          <div className="splash">
            <Art rows={GAME_OVER_ART[s.lost]} n={window.matchMedia("(max-height: 520px)").matches ? 2 : 3} className="culprit" />
            <h2 className="big-text"><PixelText text={t("gameOver")} /></h2>
            <p>{s.lost === "tries" ? t("outOfTries") : t("kickedDoorEnd")}</p>
            <Btn big autoFocus onClick={restart}>{t("tryAgain")}</Btn>
          </div>
          </Fit>
        </div>
      )}
    </div>
  );
}
