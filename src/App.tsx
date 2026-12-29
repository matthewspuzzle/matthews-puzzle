import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { setAudio, sfx } from "./game/audio";
import { BOOK_NAMES, INFO, NAMES, WIKI, translate, type Key, type Lang } from "./game/i18n";
import { SPRITE_ART, bookArt, OP_MARK } from "./game/icons";
import { calc, format, inMind, parse, type Op } from "./game/math";
import { MODULE_NAMES, type ModuleName } from "./game/modules";
import { DELTA, DOOR_CELL, EXIT, HEIGHT, NOTE, START, WIDTH, drawWorld, linked, type Cell, type Dir } from "./game/world";
import { KnowledgeBook, newBook } from "./ui/KnowledgeBook";
import { Art, Btn, Icon, Scroll, Slider, Stepper, Toggle, Win, cx, startDrag, wasDragged } from "./ui/pixel";

const SHEET = ["@calculate", "2", "+", "2"];
const SPEEDS = [0.45, 0.7, 1.1];
const THINK = [900, 550, 250];
const OPS: Op[] = ["add", "sub", "mul", "div"];
const INVENTORY = 6;
const MATH: Partial<Record<ModuleName, Op>> = { Adder: "add", Subtractor: "sub", Multiplier: "mul", Divider: "div" };

/** Messages are kept as keys so they follow the language setting. */
type Msg = [Key, ...(string | number)[]];
interface Line { id: number; name: ModuleName; out: Msg }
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
  lines: [
    { id: 1, name: "Mover", out: ["running"] },
    { id: 2, name: "Feeler", out: ["running"] },
  ] as Line[],
  nextId: 3,
  appended: 0,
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
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const hovered = useRef<{ kind: "sprite" } | { kind: "book"; op: Op } | null>(null);
  const [lang, setLang] = useState<Lang>(stored);
  const [modal, setModal] = useState<null | "executor" | "wiki" | "setup">(null);
  const [page, setPage] = useState(0);
  const [volume, setVolume] = useState(6);
  const [soundOn, setSoundOn] = useState(true);
  const [walk, setWalk] = useState(2);
  const [think, setThink] = useState(2);
  const [invert, setInvert] = useState(false);
  const [scale, setScale] = useState(2);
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

  // the 12px font stays crisp when each font pixel is a whole number of screen pixels
  useEffect(() => {
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const size = (target: number) => (12 * Math.max(1, Math.round((target * dpr) / 12))) / dpr;
      const roomy = window.innerWidth >= 1100 && window.innerHeight >= 640;
      document.documentElement.style.setProperty("--fs", `${size(roomy ? 20 : 13)}px`);
      document.documentElement.style.setProperty("--fs-s", `${size(12)}px`);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // the map takes all the room left over
  useEffect(() => {
    const el = stage.current!;
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      const exact = Math.min((el.clientWidth - 8) / WIDTH, (el.clientHeight - 8) / HEIGHT);
      const whole = Math.floor(exact * dpr) / dpr;
      setScale(whole >= exact * 0.9 ? whole : exact);
    });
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
  const addLine = (name: ModuleName, out: Msg) => {
    const g = game.current;
    const line = { id: g.nextId++, name, out };
    g.lines = [...g.lines, line];
    g.appended++;
    return line;
  };
  const feel = (key: Key) => {
    const g = game.current;
    if (!g.on.Feeler) return;
    g.lines = g.lines.map((l) => (l.name === "Feeler" ? { ...l, out: [key] } : l));
    tell([key], "Feeler");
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

  const run = (name: ModuleName) => {
    const g = game.current;
    if (g.phase !== "play") return;
    if (name === "Mover" || name === "Feeler") {
      if (g.on[name]) return deny(["alreadyRunning"], name);
      g.on = { ...g.on, [name]: true };
      addLine(name, ["running"]);
      g.turn++;
      tell(["running"], name);
      sfx.snap();
      return refresh();
    }
    if (g.busy) return deny(["busy", `!${g.busy}`]);
    g.busy = name;
    g.turn++;
    const line = addLine(name, ["noLegs"]);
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
      const out = resolve(name, target);
      g.lines = g.lines.map((l) => (l.id === line.id ? { ...l, out } : l));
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
        if ((!g.paper && !g.book) || !g.pick) return fail("noInput");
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
    game.current = fresh();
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

  const stopBody = (line: Line) => {
    const g = game.current;
    g.on = { ...g.on, [line.name as "Mover" | "Feeler"]: false };
    g.lines = g.lines.filter((l) => l.id !== line.id);
    tell(["removed"], line.name);
    sfx.forget();
    refresh();
  };

  // latest handlers for the long-lived listeners
  const api = useRef({ move, lookAway, modal, dropBook, deny });
  api.current = { move, lookAway, modal, dropBook, deny };

  useEffect(() => {
    const keys: Record<string, Dir> = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", w: "up", s: "down", a: "left", d: "right" };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const g = game.current;
      if (e.key === "Escape") {
        if (api.current.modal) {
          sfx.down();
          setModal(null);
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
          sfx.win();
          setModal(null);
          setVersion((v) => v + 1);
        }
      }
      // nothing to repaint while the map is dimmed behind a note or a book
      const ctx = canvas.current?.getContext("2d");
      if (!ctx || g.paper || g.book) return;
      const shaking = g.act === "kick" && now - g.actAt < 300;
      drawWorld(ctx, {
        x: Math.round(g.px),
        y: Math.round(g.py),
        dir: g.dir,
        frame: moving ? [1, 0, 2, 0][Math.floor(g.walked / 7) % 4] : 0,
        bob: !moving && Math.floor(now / 600) % 2 ? 1 : 0,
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

  const sprite = (name: ModuleName) => {
    const off = (name === "Mover" || name === "Feeler") && !s.on[name];
    return (
      <button
        key={name}
        type="button"
        className={cx("cell sprite", s.busy === name && "active", off && "off")}
        aria-label={NAMES[lang][name]}
        data-drop={`block:${name}`}
        {...hover({ kind: "sprite" })}
        onPointerDown={(e) =>
          startDrag(e, NAMES[lang][name], (to) => {
            // dragging a sprite out is how you would drop it, and you can't
            if (!to.startsWith("block:")) deny(["keepSprite"]);
          })
        }
        onClick={() => {
          if (!wasDragged()) run(name);
        }}
      >
        <Art rows={SPRITE_ART[name]} scale={3} />
        <span className="tip">{NAMES[lang][name]}</span>
      </button>
    );
  };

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
      <Art rows={bookArt(op)} scale={3} />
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
          <Art rows={SPRITE_ART.Rememberer} scale={2} />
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

  const wiki = WIKI[lang];

  return (
    <div className={cx("root", invert && "negative")}>
      <header className="top">
        <h1>{t("title")}</h1>
        <span className="turn">{t("turn")} {String(s.turn).padStart(3, "0")}</span>
        <nav>
          <Btn aria-label={t("executor")} onClick={() => setModal("executor")}><Art rows={["XXXXXXXX", "........", "XXXXXX..", "........", "XXXXXXXX", "........", "XXXXX...", "........"]} /><span className="lbl">{t("executor")}</span></Btn>
          <Btn aria-label={t("wiki")} onClick={() => setModal("wiki")}><Icon name="book" /><span className="lbl">{t("wiki")}</span></Btn>
          <Btn aria-label={t("setup")} onClick={() => setModal("setup")}><Icon name="gear" /><span className="lbl">{t("setup")}</span></Btn>
          <Btn aria-label={t("restart")} onClick={restart}><Icon name="again" /><span className="lbl">{t("restart")}</span></Btn>
        </nav>
      </header>

      <main className="stage">
        <div className="mapbox" ref={stage}>
        <div className="screen" data-drop="map">
          <canvas ref={canvas} width={WIDTH} height={HEIGHT} style={{ width: WIDTH * scale, height: HEIGHT * scale }} role="img" aria-label={t("maze")} />
        </div>
        </div>
        <div className="pad">
          {pad("up")}
          {pad("left")}
          {pad("down")}
          {pad("right")}
        </div>
      </main>

      <footer className="ribbon">
        {ticker}
        {memory}
        <div className="hotbar">
          <section className="group sprites">
            <h2>{t("sprites")}</h2>
            <div className="cells">{MODULE_NAMES.map(sprite)}</div>
          </section>
          <section className="group">
            <h2>{t("books")}</h2>
            <div className="cells">
              {OPS.map((op) => (
                <div key={op} className={cx("cell", s.places[op].at !== "shelf" && "ghosted")} data-drop="shelf">
                  {s.places[op].at === "shelf" ? bookButton(op) : <Art rows={bookArt(op)} scale={3} />}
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
        </div>
      </footer>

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

      {modal === "executor" && (
        <Win title={t("executor")} closeLabel={t("close")} wide onClose={() => setModal(null)}>
          <Scroll className="code" stick={s.appended}>
            <ol>
              {s.lines.map((l, i) => (
                <li key={l.id}>
                  <span className="num">{i + 1}</span>
                  <Art rows={SPRITE_ART[l.name]} />
                  <span className="who">{NAMES[lang][l.name]}</span>
                  <span className="out">{say(l.out)}</span>
                  {(l.name === "Mover" || l.name === "Feeler") && (
                    <Btn silent className="x" aria-label={`${t("close")} ${NAMES[lang][l.name]}`} onClick={() => stopBody(l)}><Icon name="close" scale={1} /></Btn>
                  )}
                </li>
              ))}
              {!s.lines.length && <li>{t("noExecution")}</li>}
            </ol>
          </Scroll>
        </Win>
      )}

      {modal === "wiki" && (
        <Win title={t("wiki")} closeLabel={t("close")} wide onClose={() => setModal(null)}>
          <div className="wiki">
            <div className="wiki-tabs" role="tablist">
              {wiki.map((w, i) => (
                <Btn key={w.tab} silent role="tab" on={i === page} onClick={() => { sfx.tab(); setPage(i); }}>{w.tab}</Btn>
              ))}
            </div>
            <Scroll className="wiki-page" key={page}>
              <h3>{wiki[page].tab}</h3>
              {wiki[page].body.map((x) => <p key={x}>{x}</p>)}
              {page === 3 &&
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
        <Win title={t("setup")} closeLabel={t("close")} onClose={() => setModal(null)}>
          <Scroll className="setup">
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
            <Art rows={s.phase === "over" ? BROKEN : ESCAPED} scale={6} />
            <h2 className="big">{t(s.phase === "over" ? "gameOver" : "levelClear")}</h2>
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
