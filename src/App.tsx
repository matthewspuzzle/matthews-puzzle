import { useEffect, useRef, useState } from "react";
import { setAudio, sfx } from "./game/audio";
import { CATEGORIES, MODULES, WIKI, type Category, type ModuleName } from "./game/modules";
import { DELTA, DOOR_CELL, EXIT, SIZE, START, drawWorld, linked, type Cell, type Dir } from "./game/world";
import { Art, Block, Btn, Icon, Scroll, Slider, Stepper, Swatch, Toggle, Win, cx, startDrag, wasDragged } from "./ui/pixel";

const SHEET = ["CALCULATE", "2", "+", "2"];
const SPEEDS = [0.45, 0.7, 1.1];
const THINK = [900, 550, 250];

interface Line { id: number; name: ModuleName | null; out: string }

const spot = ([x, y]: Cell) => ({ px: 4 + x * 32 + 8, py: 4 + y * 32 + 9 });

const fresh = () => ({
  cell: START as Cell,
  dir: "down" as Dir,
  ...spot(START),
  walked: 0,
  steps: 0,
  turn: 0,
  mem: Array<string | null>(8).fill(null),
  marked: [] as number[],
  adder: null as string | null,
  lines: [
    { id: 1, name: "Mover", out: "running" },
    { id: 2, name: "Feeler", out: "running" },
  ] as Line[],
  nextId: 3,
  appended: 0,
  on: { Mover: true, Feeler: true },
  busy: null as ModuleName | null,
  act: null as "knock" | "kick" | null,
  actAt: 0,
  unlocked: false,
  paper: false,
  pick: null as number | null,
  phase: "play" as "play" | "over" | "won",
  ticker: "",
});

const sameCell = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

export default function App() {
  const game = useRef(fresh());
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  const s = game.current;

  const canvas = useRef<HTMLCanvasElement>(null);
  const timers = useRef<number[]>([]);
  const [cat, setCat] = useState<Category>("Body");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<null | "wiki" | "setup">(null);
  const [page, setPage] = useState(0);
  const [volume, setVolume] = useState(6);
  const [soundOn, setSoundOn] = useState(true);
  const [walk, setWalk] = useState(2);
  const [think, setThink] = useState(2);
  const [invert, setInvert] = useState(false);
  const [view, setView] = useState({ k: 3, z: 1 });
  const walkRef = useRef(walk);
  walkRef.current = walk;

  useEffect(() => setAudio(volume / 10, !soundOn), [volume, soundOn]);

  // whole-number scaling keeps every pixel square at any resolution
  useEffect(() => {
    const fit = () => {
      const z = window.innerWidth >= 2400 && window.innerHeight >= 1300 ? 2 : 1;
      const W = window.innerWidth / z, H = window.innerHeight / z;
      const maxW = W >= 1040 ? W - 668 : W >= 680 ? W / 2 - 40 : W - 40;
      const maxH = W >= 680 ? H - 320 : H * 0.48;
      const want = Math.floor(Math.min(maxW, maxH) / SIZE);
      const cap = Math.max(1, Math.floor(maxW / SIZE));
      setView({ k: Math.min(8, cap, Math.max(2, want)), z });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const addLine = (name: ModuleName | null, out: string) => {
    const g = game.current;
    const line = { id: g.nextId++, name, out };
    g.lines = [...g.lines, line];
    g.appended++;
    return line;
  };
  const setOut = (id: number, out: string) => {
    const g = game.current;
    g.lines = g.lines.map((l) => (l.id === id ? { ...l, out } : l));
  };
  const feel = (out: string) => {
    const g = game.current;
    if (!g.on.Feeler) return;
    g.lines = g.lines.map((l) => (l.name === "Feeler" ? { ...l, out } : l));
    g.ticker = `Feeler > ${out}`;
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
    if (g.phase !== "play" || g.paper) return;
    if (!g.on.Mover) {
      g.ticker = "...";
      sfx.deny();
      return refresh();
    }
    const at = spot(g.cell);
    if (g.px !== at.px || g.py !== at.py) return; // still mid-step
    const turned = g.dir !== dir;
    g.dir = dir;
    if (ahead() === "gap") {
      const [dx, dy] = DELTA[dir];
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
      if (g.on[name]) {
        g.ticker = `${name} > already running`;
        sfx.deny();
      } else {
        g.on = { ...g.on, [name]: true };
        addLine(name, "running");
        g.turn++;
        g.ticker = `${name} > running`;
        sfx.snap();
      }
      return refresh();
    }
    if (g.busy) {
      g.ticker = `busy: ${g.busy}`;
      sfx.deny();
      return refresh();
    }
    g.busy = name;
    g.turn++;
    const line = addLine(name, "...");
    g.ticker = `${name} > ...`;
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
      setOut(line.id, out);
      g.busy = null;
      g.ticker = `${name} > ${out}`;
      refresh();
    }, delay);
    refresh();
  };

  const resolve = (name: ModuleName, target: "door" | "wall" | "gap"): string => {
    const g = game.current;
    const marked = g.marked.filter((i) => g.mem[i] !== null);
    const free = g.mem.indexOf(null);
    const put = (v: string) => {
      g.mem = g.mem.map((m, i) => (i === free ? v : m));
    };
    const fail = (why: string) => {
      sfx.deny();
      return why;
    };

    switch (name) {
      case "Looker": {
        const now = ahead();
        sfx.look();
        if (now === "door") {
          g.paper = true;
          g.pick = null;
          later(() => sfx.paper(), 200);
          return SHEET.join(" ");
        }
        return now === "wall" ? "bricks" : "floor";
      }
      case "Rememberer": {
        if (!g.paper || g.pick === null) return fail("no input");
        if (free < 0) return fail("memory full");
        const piece = SHEET[g.pick];
        put(piece);
        g.pick = null;
        sfx.remember();
        return `held ${piece}`;
      }
      case "Forgetter": {
        if (!marked.length) return fail("0 marked");
        g.mem = g.mem.map((m, i) => (marked.includes(i) ? null : m));
        g.marked = [];
        sfx.forget();
        return `emptied ${marked.length}`;
      }
      case "Adder": {
        const values = marked.map((i) => g.mem[i]!);
        if (values.length !== 2 || values.some((v) => Number.isNaN(Number(v)))) return fail("needs 2 marked numbers");
        g.adder = String(Number(values[0]) + Number(values[1]));
        g.marked = [];
        sfx.add();
        return "holding a result";
      }
      case "Retriever": {
        if (g.adder === null) return fail("nothing held");
        if (free < 0) return fail("memory full");
        const value = g.adder;
        put(value);
        g.adder = null;
        sfx.retrieve();
        return `got ${value}`;
      }
      case "Answerer": {
        if (!marked.length) return fail("0 marked");
        const said = marked.map((i) => g.mem[i]).join(" ");
        g.marked = [];
        sfx.say();
        if (target !== "door" || ahead() !== "door") return `said "${said}"`;
        if (said === "4") {
          g.unlocked = true;
          later(() => sfx.door(), 250);
          return `said "4". door open`;
        }
        later(() => sfx.deny(), 300);
        return `said "${said}". door shut`;
      }
      case "Knocker":
        g.act = null;
        return target === "gap" ? "hit nothing" : "knocked";
      case "Kicker":
        g.act = null;
        if (target === "door") {
          g.phase = "over";
          g.paper = false;
          setModal(null);
          later(() => sfx.gameOver(), 350);
          return "kicked door";
        }
        return target === "gap" ? "hit nothing" : "kicked";
      default:
        return "";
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
    game.current.paper = false;
    game.current.pick = null;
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
    g.ticker = `${line.name} removed`;
    sfx.forget();
    refresh();
  };

  // latest handlers for the long-lived listeners
  const api = useRef({ move, lookAway, modal });
  api.current = { move, lookAway, modal };

  useEffect(() => {
    const keys: Record<string, Dir> = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", w: "up", s: "down", a: "left", d: "right" };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") {
        if (api.current.modal) {
          sfx.down();
          setModal(null);
        } else if (game.current.paper) api.current.lookAway();
        return;
      }
      if (e.target instanceof HTMLInputElement) return;
      const dir = keys[e.key.toLowerCase()];
      if (dir && !api.current.modal) {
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
      const g = game.current;
      const ctx = canvas.current?.getContext("2d");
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
      } else if (g.phase === "play" && sameCell(g.cell, EXIT)) {
        g.phase = "won";
        g.paper = false;
        sfx.win();
        setModal(null);
        setVersion((v) => v + 1);
      }
      const shaking = g.act === "kick" && now - g.actAt < 300;
      if (ctx)
        drawWorld(ctx, {
          x: Math.round(g.px),
          y: Math.round(g.py),
          dir: g.dir,
          frame: moving ? [1, 0, 2, 0][Math.floor(g.walked / 7) % 4] : 0,
          bob: !moving && Math.floor(now / 600) % 2 ? 1 : 0,
          blink: now % 3200 < 130,
          act: g.act && now - g.actAt < 320 ? g.act : null,
          open: g.unlocked,
          shake: shaking ? (Math.floor(now / 40) % 2 ? 2 : -2) : 0,
        });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ---------- pieces of the screen ----------
  const marks = s.marked.filter((i) => s.mem[i] !== null).map((i) => s.mem[i]!);
  const socketsFor = (name: ModuleName): string[] | undefined => {
    if (name === "Adder") return [marks[0] ?? "", marks[1] ?? ""];
    if (name === "Answerer" || name === "Forgetter") return [marks.join(" ")];
    if (name === "Rememberer") return [s.pick === null ? "" : SHEET[s.pick]];
    return undefined;
  };

  const tool = (name: ModuleName) => (
    <button
      key={name}
      type="button"
      className="tool"
      aria-label={name}
      data-drop={`block:${name}`}
      onPointerDown={(e) =>
        startDrag(e, name, (t) => {
          if (t === "editor") run(name);
        })
      }
      onClick={() => {
        if (!wasDragged()) run(name);
      }}
    >
      <Block label={name} cat={MODULES[name].cat} sockets={socketsFor(name)} active={s.busy === name} />
    </button>
  );

  const names = Object.keys(MODULES) as ModuleName[];
  const found = names.filter((n) => (query ? n.toLowerCase().includes(query.toLowerCase()) : MODULES[n].cat === cat));

  const memory = (
    <div className="memory" data-drop="memory">
      {s.mem.map((v, i) => {
        const order = s.marked.filter((m) => s.mem[m] !== null).indexOf(i);
        return (
          <button
            key={i}
            type="button"
            className={cx("slot", v !== null && "full", order >= 0 && "marked")}
            aria-label={v === null ? `slot ${i + 1} empty` : `slot ${i + 1} ${v}`}
            aria-pressed={order >= 0}
            onPointerDown={(e) => {
              if (v === null) return;
              startDrag(e, v, (t) => {
                if (t.startsWith("block:") && !game.current.marked.includes(i)) mark(i);
              });
            }}
            onClick={() => {
              if (!wasDragged()) mark(i);
            }}
          >
            {v ?? "-"}
            {order >= 0 && <b>{order + 1}</b>}
          </button>
        );
      })}
    </div>
  );

  const pad = (dir: Dir) => (
    <Btn silent className={`pad-${dir}`} aria-label={`walk ${dir}`} onClick={() => move(dir)}>
      <Icon name={dir} />
    </Btn>
  );

  const open = (m: "wiki" | "setup") => () => setModal(m);

  return (
    <div className={cx("root", invert && "negative")} style={{ zoom: view.z, ["--z" as string]: view.z }}>
      <Scroll className="page">
        <header className="top">
          <h1>MATTHEW'S PUZZLE</h1>
          <span className="turn">TURN {String(s.turn).padStart(3, "0")}</span>
          <nav>
            <Btn aria-label="Wiki" onClick={open("wiki")}><Icon name="book" /><span className="lbl">WIKI</span></Btn>
            <Btn aria-label="Setup" onClick={open("setup")}><Icon name="gear" /><span className="lbl">SETUP</span></Btn>
            <Btn aria-label="Restart" onClick={restart}><Icon name="again" /><span className="lbl">RESTART</span></Btn>
          </nav>
        </header>

        <main className="layout">
          <section className="stage">
            <div className="screen" style={{ width: SIZE * view.k + 8 }}>
              <canvas ref={canvas} width={SIZE} height={SIZE} style={{ width: SIZE * view.k, height: SIZE * view.k }} aria-label="Maze, three rooms by three rooms" />
            </div>
            <p className="ticker" aria-live="polite">{s.ticker || "_"}</p>
            {memory}
            <div className="pad">
              {pad("up")}
              {pad("left")}
              {pad("down")}
              {pad("right")}
            </div>
          </section>

          <section className="panel toolbox">
            <h2>TOOLBAR</h2>
            <label className="search">
              <span aria-hidden>&gt;</span>
              <span className="field">
                <input value={query} maxLength={14} spellCheck={false} autoComplete="off" aria-label="Search blocks" onChange={(e) => { sfx.slide(0.4); setQuery(e.target.value); }} />
                <span className="mirror" aria-hidden>{query}<i />{!query && <em>search</em>}</span>
              </span>
              {query && <Btn silent aria-label="Clear search" onClick={() => { sfx.down(); setQuery(""); }}><Icon name="close" scale={1} /></Btn>}
            </label>
            <div className="shelf">
              <div className="cats" role="tablist">
                {CATEGORIES.map((c) => (
                  <Btn key={c} silent role="tab" on={!query && cat === c} onClick={() => { sfx.tab(); setCat(c); setQuery(""); }}>
                    <Swatch cat={c} />
                    {c}
                  </Btn>
                ))}
              </div>
              <Scroll className="blocks">
                {found.map(tool)}
                {!found.length && <p>no such block</p>}
              </Scroll>
            </div>
          </section>

          <section className="panel editor" data-drop="editor">
            <h2>EXECUTOR</h2>
            <Scroll className="code" stick={s.appended}>
              <ol>
                {s.lines.map((l, i) => (
                  <li key={l.id}>
                    <span className="num">{i + 1}</span>
                    <Block label={l.name!} cat={MODULES[l.name!].cat} active={l.out === "..." || l.name === "Feeler"} />
                    <span className="out">{l.out}</span>
                    {(l.name === "Mover" || l.name === "Feeler") && (
                      <Btn silent className="x" aria-label={`Remove ${l.name}`} onClick={() => stopBody(l)}><Icon name="close" scale={1} /></Btn>
                    )}
                  </li>
                ))}
                <li className="caret">
                  <span className="num">{s.lines.length + 1}</span>
                  <i />
                </li>
              </ol>
            </Scroll>
          </section>
        </main>
      </Scroll>

      {s.paper && s.phase === "play" && (
        <div className="look">
          <Scroll className="look-scroll">
            <div className="look-center" role="dialog" aria-modal="true" aria-label="What the Looker sees">
              <div className="paper">
                <i className="pin" />
                <button type="button" className={cx("piece word", s.pick === 0 && "picked")} data-i={0} {...pieceProps(0)}>CALCULATE</button>
                <div className="sum">
                  {[1, 2, 3].map((i) => (
                    <button key={i} type="button" className={cx("piece", s.pick === i && "picked")} {...pieceProps(i)}>{SHEET[i]}</button>
                  ))}
                </div>
              </div>
              <p className="ticker">{s.ticker}</p>
              {memory}
              <div className="look-actions">
                {tool("Rememberer")}
                <Btn silent onClick={lookAway}>LOOK AWAY</Btn>
              </div>
            </div>
          </Scroll>
        </div>
      )}

      {modal === "wiki" && (
        <Win title="WIKI" wide onClose={() => setModal(null)}>
          <div className="wiki">
            <div className="wiki-tabs" role="tablist">
              {WIKI.map((w, i) => (
                <Btn key={w.tab} silent role="tab" on={i === page} onClick={() => { sfx.tab(); setPage(i); }}>{w.tab}</Btn>
              ))}
            </div>
            <Scroll className="wiki-page" key={page}>
              <h3>{WIKI[page].tab}</h3>
              {WIKI[page].body.map((t) => <p key={t}>{t}</p>)}
              {WIKI[page].tab === "BLOCKS" &&
                names.map((n) => (
                  <article key={n}>
                    <Block label={n} cat={MODULES[n].cat} />
                    <p>{MODULES[n].info}</p>
                  </article>
                ))}
            </Scroll>
          </div>
        </Win>
      )}

      {modal === "setup" && (
        <Win title="SETUP" onClose={() => setModal(null)}>
          <Scroll className="setup">
            <div className="row"><span>SOUND</span><Toggle label="Sound" value={soundOn} onChange={setSoundOn} /></div>
            <div className="row"><span>VOLUME {volume}</span><Slider label="Volume" value={volume} onChange={setVolume} /></div>
            <div className="row"><span>WALK SPEED</span><Stepper label="Walk speed" value={walk} min={1} max={3} onChange={setWalk} /></div>
            <div className="row"><span>THINK SPEED</span><Stepper label="Think speed" value={think} min={1} max={3} onChange={setThink} /></div>
            <div className="row"><span>INVERT</span><Toggle label="Invert colours" value={invert} onChange={setInvert} /></div>
          </Scroll>
        </Win>
      )}

      {s.phase !== "play" && (
        <div className="end">
          <Scroll className="look-scroll">
            <div className="look-center" role="alertdialog" aria-label={s.phase === "over" ? "Game over" : "Level clear"}>
              <Art rows={s.phase === "over" ? BROKEN : ESCAPED} scale={6} />
              <h2 className="big">{s.phase === "over" ? "GAME OVER" : "LEVEL CLEAR"}</h2>
              <p>{s.phase === "over" ? "Kicker > kicked door" : `turns ${s.turn} · steps ${s.steps}`}</p>
              <Btn autoFocus onClick={restart}>{s.phase === "over" ? "TRY AGAIN" : "PLAY AGAIN"}</Btn>
            </div>
          </Scroll>
        </div>
      )}
    </div>
  );

  function pieceProps(i: number) {
    const choose = () => {
      game.current.pick = i;
      sfx.click();
      refresh();
    };
    return {
      "aria-pressed": s.pick === i,
      onClick: () => {
        if (!wasDragged()) choose();
      },
      onPointerDown: (e: React.PointerEvent) =>
        startDrag(e, SHEET[i], (t) => {
          if (t === "memory") {
            choose();
            run("Rememberer");
          }
        }),
    };
  }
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
