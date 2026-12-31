// The Lender: a shop floor, its people, a library, an abacus, a chess board, and a queue.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { bookName, translate, type Pair } from "../game/i18n";
import { playMusic, sfx } from "../game/audio";
import { joinWords } from "../game/words";
import { canonical, localize } from "../game/locale";
import { fromBase, type Ratio } from "../game/notation";
import { unmark } from "../game/mark";
import { OPS, parse, type Op } from "../game/num";
import { DROP_MARKS } from "../game/render";
import { loadRun, saveRun, clearRun } from "../game/run";
import type { Look } from "../game/cosmetics";
import type { Settings } from "../game/settings";
import { FESTIVAL_NAME, festivalsNow, nadirDate, place, type WorkerId } from "../game/nadir";
import * as shop from "../game/shop";
import * as people from "../game/people";
import { GREY, JIMMY, KHALID, LANG, POSTMAN, bodyFrom } from "../pixel/folk";
import { hasAI } from "../game/ai";
import { customerThinks, khalidWonders, postmanThinks, staffThinks } from "../game/minds";
import { logLine, markAsked, note } from "../game/memory";
import { BOOK_USE, banter, khalidAsked, meantFor, topicOf, type Said } from "../game/banter";
import { scene, teamSoFar } from "../game/world";
import { judge } from "../game/judge";
import { FARE, ask, fetchAnswer, type Flight } from "../game/pigeon";
import type { Chess } from "../game/chess";
import NumberBook from "../ui/NumberBook";
import Book, { WikiBook } from "../ui/Book";
import UnitBook from "../ui/UnitBook";
import Typewriter from "../ui/Typewriter";
import Drawer, { Bitmap, pngOf } from "../ui/Drawer";
import Abacus, { ABACUS_ART } from "../ui/Abacus";
import TalkWindow from "../ui/Talk";
import CityMap from "../ui/CityMap";
import ChessBoard from "../ui/ChessBoard";
import Ledger from "../ui/Ledger";
import ShopRoom, { type Station } from "../ui/ShopRoom";
import Loft from "../ui/scenes/Loft";
import Hands from "../ui/scenes/Hands";
import PixelText from "../ui/PixelText";
import Fit from "../ui/Fit";
import { Art, Btn, Icon, PickedText, Window, Words, cx } from "../ui/kit";
import { U } from "../ui/Units";

type BookId = Op | "wiki" | "units" | "bases" | "formats";
const BOOKS: BookId[] = [...OPS, "units", "bases", "formats", "wiki"];
type View =
  | null
  | { kind: "book"; op: BookId }
  | { kind: "sheet"; id: number }
  | { kind: "customer"; id?: number }
  | { kind: "library" | "typewriter" | "drawer" | "postman" | "jimmy" | "lang" | "khalid" | "team" | "abacus" | "chess" | "map" | "pigeon" | "ledger" | "proctor" };

const BOOK_BODY = [".XXXXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XXXXXXXXXXX.", "X..........X", ".XXXXXXXXXX."];
const GLOBE = ["..XXX..", ".X.X.X.", "X..X..X", "XXXXXXX", "X..X..X", ".X.X.X.", "..XXX.."];
const bookArt = (op: BookId) => {
  const [mark, left, top] = op === "wiki" ? [GLOBE, 3, 1] : [DROP_MARKS[op], 5, 2];
  return BOOK_BODY.map((r, y) => [...r].map((c, x) => (mark[y - top]?.[x - left] === "X" ? "." : c)).join(""));
};
const CATALOGUE_ART = ["XXXXXXXXXX", "X...XX...X", "X.XXXXXX.X", "XXXXXXXXXX", "X...XX...X", "X.XXXXXX.X", "XXXXXXXXXX", "X...XX...X", "X.XXXXXX.X", "XXXXXXXXXX"];
const PAPER_ART = [".XXXXXXXX...", ".X......XX..", ".X......XXX.", ".X.XXXX...X.", ".X........X.", ".X.XXXXXX.X.", ".X........X.", ".X.XXXXX..X.", ".X........X.", ".X.XXX....X.", ".X........X.", ".XXXXXXXXXX."];
const REMEMBER_ART = ["..XXXX..", ".X.XX.X.", "XXX..XXX", "X.XXXX.X", "XXX..XXX", ".X.XX.X.", "..XXXX..", "...XX..."];
const SHELF_NAMES: Record<string, Pair> = { map: ["city map", "城市地圖"], chess: ["chess board", "棋盤"], drawer: ["drawing desk", "繪圖桌"] };
const slotOf = (mode: shop.Mode) => (mode === "easy" ? 10 : mode === "quirky" ? 11 : 12);
const BODIES = { jimmy: JIMMY, lang: LANG, khalid: KHALID, postman: POSTMAN };
const TEAM: people.StaffId[] = ["lang", "khalid", "jimmy"];
const MOODS: Pair[] = [["furious", "大怒"], ["cross", "生氣"], ["put out", "不悅"], ["steady", "平靜"], ["content", "滿意"], ["cheerful", "開心"], ["delighted", "樂壞了"]];

type Props = {
  mode: shop.Mode;
  settings: Settings;
  look: Look;
  paused: boolean;
  onMenu: () => void;
  onRestart: () => void;
  onSetup: () => void;
  layout: { wide: boolean; labels: boolean; titled: boolean; tight: boolean; desk: boolean };
};

export default function ShopScreen(props: Props) {
  const { mode } = props;
  const lang = props.settings.lang;
  const i = lang === "zh" ? 1 : 0;
  const t = (k: string, ...a: (string | number)[]) => translate(lang, k, ...a);
  const tr = (en: string, zh: string) => (i ? zh : en);
  const [, setVersion] = useState(0);
  const redraw = () => setVersion((v) => v + 1);

  const state = useRef<(Omit<shop.Shop, "view"> & { view: View; picks: { id: string; text: string }[] }) | null>(null);
  if (!state.current) {
    const fresh = shop.newShop(mode);
    const saved = loadRun<shop.Shop>(slotOf(mode));
    const base = saved && Array.isArray(saved.queue) && saved.mode === mode ? { ...fresh, ...saved, pages: { ...fresh.pages, ...saved.pages }, staff: { ...fresh.staff, ...saved.staff } } : fresh;
    // days saved before the lenders arrived
    base.queue = base.queue.map((c) => ({ ...c, persona: c.persona ?? "patient", channel: c.channel ?? "walkin" }));
    state.current = { ...base, view: null, picks: [] };
  }
  const s = state.current;
  const world = s as unknown as shop.Shop;

  const live = useRef(props);
  live.current = props;
  const timers = useRef<number[]>([]);
  const aborts = useRef(new Set<AbortController>());
  const dead = useRef(false);
  const focus = useRef<number | null>(null);
  const gossip = useRef(new Map<number, shop.Customer>());
  // panels make room for the ringing card, however tall it is
  const ringRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const game = el.parentElement!;
    const ro = new ResizeObserver(() => game.style.setProperty("--ring", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      game.style.removeProperty("--ring");
    };
  }, []);
  const [goTo, setGoTo] = useState<{ station: Station; at: number } | null>(null);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const say = (en: string, zh: string) => (s.ticker = [en, zh]);
  const deny = (en: string, zh: string) => { say(en, zh); sfx.deny(); redraw(); };
  const controller = () => {
    const ctl = new AbortController();
    aborts.current.add(ctl);
    return ctl;
  };
  const gone = (ctl: AbortController) => dead.current || ctl.signal.aborted;

  // ---------------------------------------------------------- saving
  const discard = useRef(false);
  const persist = () => {
    if (discard.current) return;
    const { view: _view, picks: _picks, ...rest } = s;
    // nobody is saved mid-thought
    rest.queue = rest.queue.map(({ hold: _hold, ...c }) => c);
    if (s.phase === "over") clearRun(slotOf(mode));
    else saveRun(slotOf(mode), rest);
  };
  const saver = useRef(persist);
  saver.current = persist;
  useEffect(() => saver.current());
  const restart = () => {
    discard.current = true;
    clearRun(slotOf(mode));
    props.onRestart();
  };

  // ---------------------------------------------------------- views
  const open = (view: View) => {
    s.view = view;
    if (view) setSide(false);
    s.outcome = null;
    s.picks = [];
    redraw();
  };
  const closeView = () => {
    if (!s.view) return;
    if (s.view.kind === "customer") s.outcome = null;
    sfx.paper();
    open(null);
  };
  const openBook = (op: BookId) => {
    const who = people.readerOf(world, op);
    if (who) return deny(`${people.NAMES[who][0]} is reading that book.`, `${people.NAMES[who][1]}正在看那本書。`);
    sfx.paper();
    open({ kind: "book", op });
  };
  const use = (station: Station) => {
    if (s.phase !== "open" || live.current.paused) return;
    sfx.open();
    if (station === "map") shop.spend(world, 5);
    if (station === "postman" && s.minutes < s.barred && !s.emergency) return deny("The POSTman's door is shut to you for a while.", "郵差暫時不讓你進門。");
    if (station === "postman" || station === "jimmy" || station === "lang" || station === "khalid") people.talkOf(world, station);
    if (station === s.call?.key) s.call = null;
    if (station === "pigeon") {
      if (mode === "quirky") return deny("No pigeons in a proctored shift.", "監考班次不准放鴿子。");
      s.pigeons.forEach((p) => p.a && (p.seen = true));
    }
    open({ kind: station });
  };
  const walkTo = (station: Station) => {
    // the POSTman can be rung from anywhere; tap him upstairs to go in person
    if (station === "postman") return use(station);
    sfx.click();
    setGoTo({ station, at: performance.now() });
  };

  // ---------------------------------------------------------- memory
  const toggleMark = (n: number) => {
    if (s.mem[n] === null) return;
    const on = s.marked.includes(n);
    s.marked = on ? s.marked.filter((m) => m !== n) : [...s.marked, n];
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
  const remember = () => {
    const free = s.mem.indexOf(null);
    if (!s.picks.length) return deny("nothing picked", "尚未選字");
    if (free < 0) return deny("mind is full", "心智格滿了");
    const text = joinWords(s.picks.map((w) => w.text));
    s.mem = s.mem.map((m, n) => (n === free ? text : m));
    s.picks = [];
    sfx.remember();
    say(`remembered ${text}`, `記住了 ${text}`);
    redraw();
  };
  const forget = () => {
    s.mem = s.mem.map((m, n) => (s.marked.includes(n) ? null : m));
    s.marked = [];
    sfx.forget();
    redraw();
  };
  const markedText = () => joinWords(s.marked.map((n) => s.mem[n]).filter((v): v is string => v !== null));

  const turned = () => {
    sfx.paper();
    later(sfx.paper, 120);
    say("opened that page", "翻到那一頁了");
    redraw();
  };
  const turnTo = (op: Op) => {
    const nums = s.marked.map((n) => (s.mem[n] === null ? null : parse(s.mem[n]!))).filter((n): n is bigint => n !== null);
    if (nums.length !== 2) return deny("mark 2 numbers first", "請先標記 2 個數字");
    const [a, b] = nums;
    const one = 10000000000n;
    Object.assign(s.pages[op], { stepA: a || one, row: a ? 1n : 0n, stepB: b || one, entry: b ? 1n : 0n });
    turned();
  };
  const firstMarked = () => s.marked.map((n) => parse(s.mem[n] ?? "")).find((v): v is bigint => v !== null && v !== undefined);
  const turnUnitsTo = () => {
    const n = firstMarked();
    if (n === undefined) return deny("mark 1 number first", "請先標記 1 個數字");
    Object.assign(s.units, { stepA: n || 10000000000n, row: n ? 1n : 0n });
    turned();
  };
  const turnNumberTo = (page: typeof s.bases, [num, den]: Ratio, from: number) => {
    Object.assign(page, { from, num: num || 1n, den: num ? den : 1n, row: num ? 1n : 0n });
    turned();
  };
  // the bases book reads the number in its own base, or in the one written after it, as in "10 (16)"
  const turnBasesTo = () => {
    for (const n of s.marked) {
      const text = unmark(s.mem[n] ?? "").replace(/,/g, "").trim();
      const named = /^(.*?)\s*[(（](\d+)[)）]$/.exec(text);
      const base = named ? Number(named[2]) : s.bases.from;
      const v = base >= 1 && base <= 64 ? fromBase(named ? named[1] : text, base) : null;
      if (v) return turnNumberTo(s.bases, v, base);
    }
    deny("mark 1 number first", "請先標記 1 個數字");
  };
  const turnFormatsTo = () => {
    const n = firstMarked();
    if (n === undefined) return deny("mark 1 number first", "請先標記 1 個數字");
    turnNumberTo(s.formats, [n, 10000000000n], 10);
  };

  // ---------------------------------------------------------- sheets
  const takeSheet = (sheet: { text: string } | { pixels: boolean[] }) => {
    if (s.sheets.length >= shop.SHEETS) return deny("your backpack is full", "背包裝滿了");
    s.sheets = [...s.sheets, { id: s.nextId++, ...sheet } as shop.Sheet];
    if ("text" in sheet) { s.typing = ""; sfx.carriage(); }
    else s.sketch = s.sketch.map(() => false);
    later(sfx.pickup, 200);
    say("sheet kept", "收下了紙張");
    open(null);
  };
  const tear = (id: number) => {
    s.sheets = s.sheets.filter((x) => x.id !== id);
    sfx.tear();
    open(null);
  };

  // ---------------------------------------------------------- the counter
  const resolveAnswer = (c: shop.Customer, given: { text?: string; pixels?: boolean[]; paper?: boolean }, sheetId?: number) => {
    if (s.outcome || !s.queue.some((x) => x.id === c.id)) return;
    if (sheetId !== undefined) s.sheets = s.sheets.filter((x) => x.id !== sheetId);
    shop.answer(world, c, given);
    s.marked = [];
    s.picks = [];
    (s.outcome!.good ? sfx.retrieve : sfx.deny)();
    s.ticker = s.outcome!.line;
    redraw();
  };
  const refuse = (c: shop.Customer) => {
    if (s.outcome) return;
    shop.refuse(world, c);
    sfx.tear();
    redraw();
  };
  // what each customer has heard and said, for their own mind
  const heardBy = useRef(new Map<number, string[]>());
  const settle = (c: shop.Customer, given: { text?: string; pixels?: boolean[]; paper?: boolean }, verdict: { good: boolean; line?: Pair; said?: boolean }) => {
    shop.answer(world, c, given, verdict);
    heardBy.current.delete(c.id);
    s.marked = [];
    s.picks = [];
    (s.outcome?.good === false ? sfx.deny : sfx.retrieve)();
    if (s.outcome) s.ticker = s.outcome.line;
  };
  /** Their mind hears the answer, reads the sheet or looks at the drawing. */
  const listen = (c: shop.Customer, given: { text?: string; pixels?: boolean[]; paper?: boolean }, sheetId?: number) => {
    const key = `c${c.id}`;
    if (s.outcome || thinking.current.has(key) || !s.queue.some((x) => x.id === c.id)) return;
    greet(c);
    if (sheetId !== undefined) s.sheets = s.sheets.filter((x) => x.id !== sheetId);
    const said: Pair = given.text ? [given.text, given.text] : ["(a sketch)", "（一張素描）"];
    people.push(world, key, "you", said, !!given.paper);
    const log = heardBy.current.get(c.id) ?? [`Customer: ${c.preamble[0]}`, `Customer: ${c.q.text[0]}`];
    heardBy.current.set(c.id, log);
    log.push(`Lender: ${given.text ? unmark(given.text) : "(hands over a drawing)"}`);
    const right = !!given.text && !c.q.draw && !c.asking && c.q.accept.length > 0 && judge(given.text, c.q.accept, c.q.text.join(" "));
    const mayAsk = !c.again && !c.asking && !c.q.draw && c.kind !== "grey" && !c.q.tag && Math.random() < 0.3;
    c.hold = true;
    const q = c.q;
    (given.paper ? sfx.paper : sfx.say)();
    think1(key, (signal) => customerThinks({
      name: c.name[0], persona: c.persona, mind: c.mind, motive: c.motive, from: c.from && { bright: "Bright's", arcade: "the Arcade", tsang: "Tsang's" }[c.from],
      question: c.q.text[0], accept: c.q.accept, wantsDrawing: !!c.q.draw, grey: c.kind === "grey", history: log.slice(-8), asking: c.asking?.q[0], mayAsk,
      around: c.channel === "phone" ? "You are on the telephone, so you cannot see the shop." : `You ${c.channel === "paper" ? "handed a slip of paper in" : "stand"} at the marble-topped counter of the Lender, on a red rug: the bell, store telephone and till before you, bookcases, a framed city map and the pigeons' window behind, the lenders' desks either side. It is ${shop.clock(s.minutes)}. You have not been told the weather, so do not mention it.`,
    }, unmark(given.text ?? ""), signal, given.pixels && pngOf(given.pixels)), (r) => {
      c.hold = false;
      if (!s.queue.some((x) => x.id === c.id) || s.phase !== "open" || c.q !== q) return;
      const reply = (line: Pair) => { log.push(`Customer: ${line[0]}`); people.push(world, key, "them", line, people.writes(c)); sfx.say(); };
      if (!r) {
        // their mind is out of reach: the plain rules stand in
        const heard = given.pixels ? "answer" : people.hears(c, given.text!);
        if (heard === "refuse") return refuse(c);
        if (c.asking) return settle(c, { ...given, text: c.asking.given }, { good: true, said: true });
        if (heard === "talk") return reply(people.talkBack(c));
        return settle(c, given, { good: c.q.draw ? !!given.pixels : judge(given.text ?? "", c.q.accept, c.q.text.join(" ")), said: true });
      }
      if (r.kind === "refuse" && !right) return refuse(c);
      if ((r.kind === "talk" || (c.q.draw && !given.pixels)) && !right) return reply(r.reply);
      const good = c.q.draw ? !!given.pixels && r.correct : right || r.correct;
      if (good && r.followUp && mayAsk) {
        c.asking = { q: r.followUp, given: given.text ?? "" };
        // asked once, not twice
        return reply(/[?？]/.test(r.reply[0]) ? r.reply : [`${r.reply[0]} ${r.followUp[0]}`, `${r.reply[1]}${r.followUp[1]}`]);
      }
      // the grey coat and private matters keep their own words; a reply at odds with the sum is dropped
      const line = good && (c.q.tag || !r.correct) ? undefined : r.reply;
      settle(c, c.asking ? { ...given, text: c.asking.given } : given, { good, line, said: true });
    });
  };
  const speak = (c: shop.Customer, text: string) => {
    if (hasAI()) return listen(c, { text: typed(text) });
    const heard = people.hears(c, typed(text));
    if (heard === "answer") return resolveAnswer(c, { text: typed(text) });
    people.push(world, `c${c.id}`, "you", [text, text]);
    if (heard === "refuse") return refuse(c);
    people.push(world, `c${c.id}`, "them", people.talkBack(c), people.writes(c));
    sfx.say();
    redraw();
  };
  /** Their first words, the first time you attend to them. */
  const greet = (c: shop.Customer) => {
    const key = `c${c.id}`;
    if (s.talks[key]) return;
    people.push(world, key, "them", c.preamble, c.channel === "paper");
    people.push(world, key, "them", c.q.text, c.channel === "paper");
  };
  const callerAt = (id?: number) =>
    id !== undefined ? s.queue.find((c) => c.id === id) ?? null : shop.inLine(world)[0] ?? shop.present(world).find((c) => c.channel === "phone") ?? null;
  const answerCall = () => {
    const call = s.call;
    if (!call) return;
    s.call = null;
    sfx.open();
    if (call.key.startsWith("c")) return open({ kind: "customer", id: Number(call.key.slice(1)) });
    const kind = call.key as people.StaffId | "postman";
    people.talkOf(world, kind);
    open({ kind });
  };

  // ---------------------------------------------------------- pigeons
  const fly = (bird: shop.Pigeon) => {
    const ctl = controller();
    const trip = bird.source
      ? fetchAnswer(bird.source, bird.flight, lang === "zh" ? 1 : 0, ctl.signal)
      : ask(canonical(bird.q), ctl.signal).then((r): Pair | null => ("answer" in r ? [r.answer, r.answer] : null));
    Promise.all([trip, new Promise((r) => later(() => r(null), bird.flight === "lender" ? 2500 : 4500))])
      .then(([a]) => {
        if (gone(ctl)) return;
        s.pigeons = s.pigeons.map((p) => (p.id === bird.id ? { ...p, a: a ?? ["The pigeon returned with nothing.", "鴿子空手回來了。"], seen: s.view?.kind === "pigeon" } : p));
        if (a) { say("a pigeon perched on your shoulder", "一隻鴿子停在你肩上"); sfx.retrieve(); }
        else {
          // nothing found: the fare comes back
          s.money += bird.flight === "lender" ? 1 : 3;
          say("the pigeon returned with nothing", "鴿子空手回來了");
          sfx.deny();
        }
        redraw();
      })
      .catch(() => {})
      .finally(() => aborts.current.delete(ctl));
  };
  const sendPigeon = (flight: Flight, q: string, source: shop.Pigeon["source"]) => {
    const fare = s.workers.includes("keeper") ? Math.ceil(FARE[flight] / 2) : FARE[flight];
    if (mode === "quirky") return;
    if (s.pigeons.filter((p) => !p.a).length >= shop.PIGEONS) return deny("Both pigeons are still out.", "兩隻鴿子都還沒回來。");
    if (s.money < fare) return deny("Not enough for the fare.", "付不起鴿子的路費。");
    s.money -= fare;
    const bird: shop.Pigeon = { id: s.nextId++, q: Array.from(q).slice(0, 90).join(""), a: null, flight, seen: false, source };
    s.pigeons = [...s.pigeons.slice(-3), bird];
    say("a pigeon flew off", "一隻鴿子飛走了");
    sfx.swish();
    shop.spend(world, flight === "lender" ? 30 : 45);
    redraw();
    fly(bird);
  };

  // ---------------------------------------------------------- people
  const think = () => [900, 550, 250][live.current.settings.think - 1];
  const typed = (text: string) => canonical(text);
  // who is thinking just now; the box waits for them
  const thinking = useRef(new Set<string>());
  /** Runs one thought, and forgets it if the shop has been left meanwhile. */
  const think1 = async <T,>(key: string, job: (signal: AbortSignal) => Promise<T>, then: (value: T | null) => void) => {
    const ctl = controller();
    thinking.current.add(key);
    redraw();
    try {
      const value = await job(ctl.signal).catch(() => null);
      if (gone(ctl)) return;
      thinking.current.delete(key);
      then(value as T | null);
      redraw();
    } finally {
      thinking.current.delete(key);
      aborts.current.delete(ctl);
    }
  };
  const situationOf = (id: people.StaffId, asked: shop.Customer | null) => {
    const w = s.staff[id];
    return [
      mode === "mingle" ? "A free day: the shop is closed to customers; the team may chat, plan, study and give each other feedback." : mode === "quirky" ? "A proctored exam shift: lenders may talk but must not give answers or help." : "A working day in the shop.",
      `Day ${s.day}. Your mood: ${w.mood} (-3 furious to 3 delighted).`,
      scene(world, id),
      mode === "quirky" ? "Never state any fact, number or unit that could help answer a customer's question, even if asked." : asked ? `The customer the boss is attending to (${asked.name[0]}) asked: "${asked.q.text[0]}". Do not answer it yourself in this reply.` : "",
    ].filter(Boolean).join(" ");
  };
  const tellStaff = (id: people.StaffId, text: string, paper = false, pixels?: boolean[], order?: "help" | "serve" | "pigeon" | "dropbook") => {
    if (thinking.current.has(id)) return;
    const asked = s.queue.find((c) => c.id === focus.current) ?? callerAt();
    const said = pixels ? tr("(shows a drawing)", "（拿出一張畫）") : text;
    if (!hasAI()) {
      people.talkStaff(world, id, typed(said), paper, asked);
      (paper ? sfx.paper : sfx.say)();
      return redraw();
    }
    const before = s.talks[id];
    people.push(world, id, "you", [said, said], paper);
    const mine = s.talks[id];
    (paper ? sfx.paper : sfx.say)();
    think1(id, (signal) => staffThinks(id, unmark(said), situationOf(id, asked), signal, pixels && pngOf(pixels)), (r) => {
      if (s.talks[id] !== mine) return;
      if (!r) {
        s.talks[id] = before;
        return people.talkStaff(world, id, typed(said), paper, asked);
      }
      people.talkStaff(world, id, typed(said), paper, asked, { intent: order ?? r.intent, line: r.reply, mood: r.mood });
      sfx.say();
    });
  };
  /** Whoever is speaking in a team talk just now. */
  const speaking = useRef<people.StaffId | null>(null);
  /** A free day: all three hear you, and each answers in turn, having heard the others. */
  const tellTeam = (text: string) => {
    if (thinking.current.has("team")) return;
    const add = (who: "you" | "them", line: Pair, name?: Pair) => (s.team = [...s.team.slice(-7), { n: s.nextId++, who, text: line, name }]);
    add("you", [text, text]);
    sfx.say();
    const heard: string[] = [];
    const prior: Said[] = [];
    const words = unmark(text);
    const answering = khalidAsked(world);
    const earlier = teamSoFar({ ...world, team: s.team.slice(0, -1) });
    // anyone called by name speaks first
    const called: [people.StaffId, RegExp][] = [["jimmy", /jimmy|吉米/i], ["lang", /\blang\b|郎/i], ["khalid", /khalid|哈立德/i]];
    const first = called.filter(([, re]) => re.test(words)).map(([id]) => id);
    const order = [...first, ...TEAM.filter((id) => !first.includes(id))];
    const topic = topicOf(meantFor(words));
    const rest = () => new Promise<void>((done) => later(done, think()));
    think1("team", async (signal) => {
      for (const id of order) {
        speaking.current = id;
        redraw();
        let r = hasAI() ? await staffThinks(id, words, `${situationOf(id, null)} This is a team talk: the three of you are each at your own table, listening to the boss. ${earlier} ${heard.length ? `Already said just now, in answer to the boss: ${heard.join(" / ")}. Add something of your own; You have heard them: take a different angle, react to a colleague by name if it is natural (agree, tease, correct), and do not reuse their opening words, their idea, or the thing they mentioned (if one brought up the cat or the tea, you don't). Talk in turns like people round a table: one or two short sentences, under 110 English characters (or 40 Chinese characters) in all.` : "You answer first."}`, signal) : null;
        if (signal.aborted) return;
        // out of reach, or no model at all: they still answer for themselves
        if (!r) {
          await rest();
          if (signal.aborted) return;
          const reply = banter(world, id, words, prior, answering && id === "khalid");
          const topic = topicOf(meantFor(words, id));
          const mood = topic === "sorry" ? 2 : topic === "insult" ? -2 : topic === "thanks" && id !== "khalid" ? 1 : 0;
          logLine(id, "Player", words);
          logLine(id, "You", reply[0]);
          r = { reply, mood, intent: "chat" };
        }
        s.staff[id].mood = Math.max(-3, Math.min(3, s.staff[id].mood + r.mood));
        prior.push({ id, topic });
        heard.push(`${people.NAMES[id][0]}: ${r.reply[0]}`);
        add("them", r.reply, people.NAMES[id]);
        sfx.say();
        redraw();
      }
      speaking.current = null;
      // what was planned on a free day is kept, model or no model
      if (topic === "plan" && !hasAI()) order.forEach((id) => note(id, `Team plan from the boss: ${words.slice(0, 110)}`));
    }, () => {});
  };
  const khalidAsks = () => {
    if (thinking.current.has("khalid")) return;
    const show = (q: Pair) => {
      people.talkOf(world, "khalid");
      people.push(world, "khalid", "them", q);
      markAsked(q[0]);
      if (s.view?.kind !== "khalid" && !s.call) {
        s.call = { from: "khalid", key: "khalid", left: 25, line: ["Brother Khalid has a question for you.", "哈立德兄弟有問題想請教你。"] };
        sfx.bell();
      }
    };
    if (!hasAI()) return show(people.cannedWonder());
    think1("khalid", (signal) => khalidWonders(situationOf("khalid", null), signal), (q) => show(q ?? people.cannedWonder()));
  };
  const tellPostman = (text: string, paper = false) => {
    if (thinking.current.has("postman")) return;
    if (!hasAI()) return postmanSays(people.talkPostman(world, typed(text), paper), paper);
    const before = s.talks.postman;
    people.push(world, "postman", "you", [text, text], paper);
    (paper ? sfx.paper : sfx.say)();
    think1("postman", (signal) => postmanThinks(unmark(text), s.emergency?.kind ?? null, s.warned, signal, `It is ${shop.clock(s.minutes)} on ${nadirDate(s.day)[0]}. Downstairs the shop has ${shop.present(world).length} customer(s) waiting; till N$ ${s.money}.`), (r) => {
      if (!r) s.talks.postman = before;
      postmanSays(people.talkPostman(world, typed(text), paper, r ?? undefined), paper);
    });
  };
  const postmanSays = (thrown: boolean, paper: boolean) => {
    (paper ? sfx.paper : sfx.say)();
    if (thrown) {
      sfx.kickDoor();
      s.rep = Math.max(0, s.rep - 2);
      s.barred = s.minutes + 90;
      say("The POSTman threw you out.", "郵差把你轟了出去。");
      // long enough to read why
      later(() => {
        if (s.view?.kind !== "postman") return;
        open(null);
        setGoTo({ station: "customer", at: performance.now() });
      }, 1400 + think());
    }
    redraw();
  };
  const keep = (text: string) => {
    if (s.sheets.length >= shop.SHEETS) return deny("your backpack is full", "背包裝滿了");
    s.sheets = [...s.sheets, { id: s.nextId++, text: text.slice(0, 80) }];
    sfx.paper();
    redraw();
  };

  // the shop's own life, one second at a time. On a working day the clock runs
  // and the street keeps sending people in.
  const live1 = () => {
    if (s.phase !== "open" || live.current.paused || document.hidden || s.view?.kind === "proctor") return;
    if (mode !== "mingle") {
      shop.spend(world, shop.PACE);
      if ((s.phase as string) !== "open") { s.view = s.outcome ? s.view : null; sfx.paper(); return redraw(); }
      const n = s.queue.length;
      shop.moreCustomers(world);
      if (s.queue.length !== n) invite();
      else if (s.ticks % 45 === 10) invite();
    }
    for (const h of people.tick(world)) {
      if (h.wonder) khalidAsks();
      if (h.say) s.ticker = h.say;
      if (h.sound === "ring") { sfx.bell(); later(sfx.bell, 260); }
      else if (h.sound) sfx[h.sound]();
    }
    redraw();
  };
  const liveRef = useRef(live1);
  liveRef.current = live1;
  useEffect(() => {
    const t = window.setInterval(() => liveRef.current(), 1000);
    return () => window.clearInterval(t);
  }, []);

  // ---------------------------------------------------------- effects
  const invite = () => {
    if (mode !== "easy" || !hasAI()) return;
    const ctl = controller();
    shop.inviteStranger(ctl.signal).catch(() => {}).finally(() => aborts.current.delete(ctl));
  };
  const flyRef = useRef(fly);
  flyRef.current = fly;
  useEffect(() => {
    dead.current = false;
    playMusic("shop");
    s.pigeons.filter((p) => !p.a).forEach((p) => flyRef.current(p));
    const save = () => saver.current();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      dead.current = true;
      timers.current.forEach(clearTimeout);
      aborts.current.forEach((a) => a.abort());
      save();
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
    };
  }, []);
  // a stranger for later, written while the day goes on
  useEffect(invite, [s.day]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !live.current.paused && !(e.target instanceof HTMLTextAreaElement)) close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const close = useRef(closeView);
  close.current = () => (s.view ? closeView() : setSide(false));

  // the proctor: a Quirky shift notices when you look elsewhere, and takes no pasted answers
  useEffect(() => {
    if (mode !== "quirky") return;
    let away = false;
    const leave = () => {
      if (document.hidden) away = true;
      else window.setTimeout(() => { if (!document.hasFocus() && !live.current.paused) away = true; }, 200);
    };
    const back = () => {
      if (!away || document.hidden) return;
      away = false;
      if (shop.caught(world)) {
        sfx.deny();
        s.view = { kind: "proctor" };
        s.picks = [];
        redraw();
      }
    };
    const block = (e: Event) => e.preventDefault();
    const seen = () => (document.hidden ? leave() : back());
    window.addEventListener("blur", leave);
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", seen);
    document.addEventListener("paste", block, true);
    document.addEventListener("drop", block, true);
    return () => {
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", seen);
      document.removeEventListener("paste", block, true);
      document.removeEventListener("drop", block, true);
    };
  }, []);

  // ---------------------------------------------------------- the card catalogue
  // Everything that is not the shop floor is filed in a drawer that pulls out over it.
  const [side, setSide] = useState(false);
  const sideRef = useRef(side);
  sideRef.current = side;
  const [leaf, setLeaf] = useState<"places" | "desk">("places");
  const showSide = (on: boolean) => {
    if (on !== sideRef.current) (on ? sfx.paper : sfx.down)();
    setSide(on);
  };
  // desks with room to spare pin the queue beside the map
  const [wing, setWing] = useState(0);
  const stage = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const measure = () => {
      const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--u")) || 2;
      setWing(Math.floor((el.clientWidth - Math.min(el.clientWidth, (el.clientHeight * 4) / 3)) / 2 / u));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  // ---------------------------------------------------------- shared pieces
  const waiting = shop.present(world);
  const line = shop.inLine(world);
  const customer = line[0] ?? null;
  const picked = s.picks.map((w) => w.id);
  const view = s.view;
  const pickedText = localize(joinWords(s.picks.map((w) => w.text)));

  const ticker = (
    <p className="ticker" aria-live="polite">
      {s.ticker ? <U text={localize(s.ticker[i])} /> : "_"}
    </p>
  );
  const memory = (
    <div className="memory" role="group" aria-label={t("memory")}>
      <span className="mind">{t("mind")}</span>
      <div className="slots">
        {s.mem.map((raw, n) => {
          const v = raw === null ? null : localize(raw);
          const order = s.marked.filter((m) => s.mem[m] !== null).indexOf(n);
          // a long entry takes a wider slot (Chinese glyphs count double)
          const length = v === null ? 0 : [...v].reduce((a, c) => a + (c > "\u2e7f" ? 2 : 1), 0);
          return (
            <button type="button" key={n} data-size={length > 22 ? "full" : length > 6 ? "wide" : undefined} className={cx("slot", v !== null && "full", order >= 0 && "marked")} aria-pressed={order >= 0} aria-label={`${t("slot")} ${n + 1} ${v ?? t("empty")}`} onClick={() => toggleMark(n)}>
              <span><U text={v ?? "-"} /></span>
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
      {memory}
      <div className="row center">
        <span className="pick-now">{s.picks.length ? <U text={t("picked", pickedText)} /> : ""}</span>
        <Btn silent data-key="r" disabled={!s.picks.length} onClick={remember}><Art rows={REMEMBER_ART} />{t("remember")}</Btn>
        <Btn silent data-key="f" disabled={!s.marked.length} onClick={forget}>{tr("FORGET", "遺忘")}</Btn>
      </div>
    </div>
  );

  const hint = (() => {
    const shelf = customer?.q.shelf;
    if (!shelf || !s.workers.includes("archivist") || mode === "quirky") return null;
    return SHELF_NAMES[shelf]?.[i] ?? (shelf === "wiki" ? t("wiki") : bookName(lang, shelf));
  })();

  // ---------------------------------------------------------- overlays
  let overlay: ReactNode = null;
  if (view?.kind === "book" && view.op === "wiki")
    overlay = <WikiBook lang={lang} state={s.wiki} picked={picked} onPick={pick} onClose={closeView} onDrop={() => open({ kind: "library" })}>{recall}</WikiBook>;
  else if (view?.kind === "book" && view.op === "units")
    overlay = <UnitBook lang={lang} state={s.units} picked={picked} onPick={pick} onClose={closeView} onDrop={() => open({ kind: "library" })} onTurnTo={turnUnitsTo}>{recall}</UnitBook>;
  else if (view?.kind === "book" && (view.op === "bases" || view.op === "formats")) {
    const kind = view.op;
    overlay = <NumberBook key={kind} kind={kind} lang={lang} state={s[kind]} picked={picked} onPick={pick} onClose={closeView} onDrop={() => open({ kind: "library" })} onTurnTo={kind === "bases" ? turnBasesTo : turnFormatsTo}>{recall}</NumberBook>;
  } else if (view?.kind === "book") {
    const op = view.op as Op;
    overlay = <Book key={op} op={op} lang={lang} state={s.pages[op]} picked={picked} onPick={pick} onClose={closeView} onDrop={() => open({ kind: "library" })} onTurnTo={() => turnTo(op)}>{recall}</Book>;
  } else if (view?.kind === "library")
    overlay = (
      <Window title={tr("THE LIBRARY", "藏書架")} onClose={closeView} station className="library-window">
        <div className="scroll grow">
          <div className="station">
            <p className="center-text">{tr("A book in a lender's hands cannot be opened.", "知識行員手上的書，你打不開。")}</p>
            <div className="library">
              {BOOKS.map((op) => {
                const who = people.readerOf(world, op);
                return (
                  <Btn silent key={op} className={cx("tome", `spine-${op}`)} disabled={!!who} onClick={() => openBook(op)}>
                    <Art rows={bookArt(op)} n={2} />
                    <span>{op === "wiki" ? t("wiki") : bookName(lang, op)}{who && <small>{tr(`${people.NAMES[who][0]} has it`, `${people.NAMES[who][1]}在看`)}</small>}<small className="tome-use">{BOOK_USE[op][i]}</small></span>
                  </Btn>
                );
              })}
            </div>
          </div>
        </div>
      </Window>
    );
  else if (view?.kind === "typewriter")
    overlay = (
      <Typewriter lang={lang} text={s.typing} picked={picked} onText={(v) => { s.typing = v; s.picks = s.picks.filter((w) => !w.id.startsWith("typing")); redraw(); }} onPick={pick} onTake={() => takeSheet({ text: s.typing.trim() })} onClose={closeView}>
        <div className="row center">
          <Btn silent disabled={!s.marked.length} onClick={() => { s.typing = `${s.typing}${s.typing && !s.typing.endsWith(" ") ? " " : ""}${localize(markedText())}`.slice(0, 80); s.marked = []; sfx.key(); redraw(); }}>{tr("TYPE MARKED", "打出標記內容")}</Btn>
        </div>
        {recall}
      </Typewriter>
    );
  else if (view?.kind === "drawer")
    overlay = <Drawer lang={lang} pixels={s.sketch} onChange={(p) => { s.sketch = p; redraw(); }} onTake={() => takeSheet({ pixels: s.sketch })} onClose={closeView} />;
  else if (view?.kind === "team")
    overlay = (
      <TalkWindow key="team" lang={lang} title={tr("MINGLE", "閒聚")} name={tr("The team", "全體")} body={null}
        role={tr("Ms. Lang, Khalid and Mr. Jimmy", "郎女士、哈立德和吉米先生")}
        talk={{ prev: null, cur: null }} lines={s.team} busy={thinking.current.has("team")} picked={picked}
        thinker={speaking.current ? people.NAMES[speaking.current][i] : undefined}
        seats={TEAM.map((id) => {
          const w = s.staff[id];
          return { id, name: people.NAMES[id][i], speaking: thinking.current.has("team") && speaking.current === id, note: `${MOODS[w.mood + 3][i]} · ${people.TASK_SAYS[w.task][i]}` };
        })} marked={localize(markedText())} sheets={[]}
        onPick={pick} onSend={tellTeam} onKeep={keep} onClose={closeView} onSheet={() => {}}>
        {recall}
      </TalkWindow>
    );
  else if (view?.kind === "postman" || view?.kind === "jimmy" || view?.kind === "lang" || view?.kind === "khalid") {
    const id = view.kind;
    const w = id === "postman" ? null : s.staff[id];
    const tell = (text: string, paper = false) => (id === "postman" ? tellPostman(text, paper) : tellStaff(id, text, paper));
    const gone = id === "postman" && s.minutes < s.barred && !s.emergency;
    overlay = (
      <TalkWindow key={id} lang={lang} title={id === "postman" ? tr("UPSTAIRS", "二樓") : tr("A LENDER'S DESK", "知識行員的桌前")} name={people.NAMES[id][i]} body={BODIES[id]} desk={id === "postman" ? undefined : id} busy={thinking.current.has(id)}
        role={<>{people.ROLES[id][i]}{w && <><br />{MOODS[w.mood + 3][i]} · {people.TASK_SAYS[w.task][i]}{w.book ? ` · ${w.book === "wiki" ? t("wiki") : bookName(lang, w.book)}` : ""}</>}</>}
        talk={people.talkOf(world, id)} picked={picked} marked={localize(markedText())} sheets={w ? s.sheets : s.sheets.filter((x) => x.text)} closed={gone}
        onPick={pick} onSend={(text) => tell(text)} onKeep={keep} onClose={closeView}
        onSheet={(sheet) => {
          if (thinking.current.has(id) || (!sheet.text && id === "postman")) return;
          s.sheets = s.sheets.filter((x) => x.id !== sheet.id);
          if (id !== "postman" && sheet.pixels) tellStaff(id, "", true, sheet.pixels);
          else tell(sheet.text!, true);
        }}
        actions={w && mode !== "mingle" && (
          <div className="row center orders">
            {([["help", "HELP ME WITH THIS", "幫我查這題"], ["serve", "TAKE THE COUNTER", "你去看櫃台"], ["pigeon", "SEND A PIGEON", "放鴿子查詢"], ["dropbook", "PUT THE BOOK DOWN", "把書放下"]] as const).map(([order, en, zh]) => (
              <Btn silent key={order} onClick={() => view.kind !== "postman" && tellStaff(view.kind as people.StaffId, i ? zh : en.charAt(0) + en.slice(1).toLowerCase(), false, undefined, order)}>{i ? zh : en}</Btn>
            ))}
          </div>
        )}>
        <p className="fine center-text">{tr("What you say and draw is sent to an outside AI service (Google Gemini).", "你說的話和畫的圖會傳送到外部 AI 服務（Google Gemini）。")}</p>
        {w && recall}
      </TalkWindow>
    );
  } else if (view?.kind === "customer") {
    const done = s.outcome;
    const c = callerAt(view.id);
    const key = `c${done?.id ?? c?.id}`;
    if (c && !done) {
      greet(c);
      focus.current = c.id;
    }
    const talk = s.talks[key] ?? null;
    const phone = c?.channel === "phone";
    const shown = talk ? [talk.prev?.text[0], talk.cur?.text[0]] : [];
    const price = (f: Flight) => (s.workers.includes("keeper") ? Math.ceil(FARE[f] / 2) : FARE[f]);
    const last = done ? gossip.current.get(done.id!) : null;
    const who = c && (!done || c.id === done.id) ? c : last;
    if (c) gossip.current.set(c.id, c);
    overlay = (
      <TalkWindow key={key} lang={lang} title={phone && !done ? tr("THE TELEPHONE", "電話") : tr("THE COUNTER", "櫃台")} name={who ? who.name[i] : tr("THE COUNTER", "櫃台")}
        role={who ? <><U text={`${tr("offers", "出價")} N$ ${who.q.price}`} />{who.from && <><br />{tr("from ", "來自")}{place(who.from).name[i]}</>}</> : ""} body={who ? (who.kind === "grey" ? GREY : bodyFrom(who.id)) : null} look={who?.look}
        talk={talk} busy={!done && !!c && thinking.current.has(`c${c.id}`)} picked={picked} marked={localize(markedText())} sheets={phone ? [] : s.sheets} closed={!!done || !c}
        ticket={c && !done && !shown.includes(c.q.text[0]) ? (
          <article className="card ticket"><p className="line-who">{tr("THEY ASKED", "所問")}</p><Words prose text={c.q.text[i]} id={`ask${c.id}-${i}`} picked={picked} onPick={pick} /></article>
        ) : null}
        onPick={pick} onKeep={keep} onClose={closeView}
        onSend={(text) => c && speak(c, text)}
        onSheet={(sheet) => c && (hasAI() ? listen : resolveAnswer)(c, sheet.pixels ? { pixels: sheet.pixels, paper: true } : { text: sheet.text, paper: true }, sheet.id)}
        actions={c && (
          <div className="row center orders">
            <Btn silent onClick={() => refuse(c)}>{tr("REFUSE", "拒絕")}</Btn>
            {mode === "easy" && (["lender", "state"] as Flight[]).map((f) => (
              <Btn silent key={f} onClick={() => sendPigeon(f, c.q.text[i], c.q)}><U text={`${f === "lender" ? tr("PIGEON: LENDER", "鴿：同行") : tr("PIGEON: CITY-STATE", "鴿：外邦城")} N$ ${price(f)}`} /></Btn>
            ))}
            {people.STAFF_IDS.map((id) => <Btn silent key={id} onClick={() => use(id)}>{tr(`ASK ${people.NAMES[id][0].toUpperCase()}`, `請教${people.NAMES[id][1]}`)}</Btn>)}
          </div>
        )}>
        {done ? (
          <>
            <div className={cx("card center-text verdict", done.good ? "good" : "bad")} role="status"><p><U text={done.earned > 0 ? `+ N$ ${done.earned}` : done.good ? tr("Settled.", "了結。") : tr("No payment.", "分文未收。")} /></p></div>
            <div className="row center">
              <Btn big autoFocus onClick={() => { const again = !!c && c.id === done.id; s.outcome = null; sfx.paper(); if (again) redraw(); else open(null); invite(); }}>{tr("CARRY ON", "繼續")}</Btn>
            </div>
          </>
        ) : !c ? (
          <p className="card center-text">{tr("Nobody is waiting just now.", "現在沒有人在排隊。")}</p>
        ) : (
          <>
            {hint && <p className="card center-text">{tr("Archivist: try the ", "檔案員：查查")}{hint}</p>}
            {s.pigeons.filter((p) => p.source && p.source.text[0] === c.q.text[0]).map((p) => (
              <article className="card" key={p.id}>
                {p.a ? <Words keepYears text={p.a[i]} id={`pigeon${p.id}-${i}`} picked={picked} onPick={pick} /> : <p className="flying center-text" role="status">{t("flying")}...</p>}
              </article>
            ))}
            {recall}
          </>
        )}
      </TalkWindow>
    );
  }
  else if (view?.kind === "abacus")
    overlay = (
      <Abacus lang={lang} beads={s.abacus} picked={picked} onPick={pick} onClose={closeView} onChange={(beads) => { s.abacus = beads; s.picks = s.picks.filter((w) => !w.id.startsWith("abacus")); redraw(); }}>
        {recall}
      </Abacus>
    );
  else if (view?.kind === "chess")
    overlay = <ChessBoard lang={lang} game={s.chess as Chess | null} solo={mode === "quirky"} onChange={(c) => { s.chess = c; redraw(); }} onClose={closeView} />;
  else if (view?.kind === "map")
    overlay = <CityMap lang={lang} picked={picked} onPick={pick} onClose={closeView}>{recall}</CityMap>;
  else if (view?.kind === "pigeon")
    overlay = (
      <Window title={t("pigeon")} onClose={closeView} wide station className="pigeon-window">
        <div className="scroll grow">
          <div className="station">
            <div className="encounter">
              <Loft home={shop.PIGEONS - s.pigeons.filter((p) => !p.a).length} total={shop.PIGEONS} away={s.pigeons.some((p) => !p.a)} label={`${shop.PIGEONS - s.pigeons.filter((p) => !p.a).length}/${shop.PIGEONS}`} />
            </div>
            <p className="card fares"><span><U text={tr(`Fare by Query Pigeon: a lender N$ ${s.workers.includes("keeper") ? Math.ceil(FARE.lender / 2) : FARE.lender}, a city-state N$ ${s.workers.includes("keeper") ? Math.ceil(FARE.state / 2) : FARE.state}. Till N$ ${s.money}.`, `查詢信鴿路費：同行 N$ ${s.workers.includes("keeper") ? Math.ceil(FARE.lender / 2) : FARE.lender}，外邦城 N$ ${s.workers.includes("keeper") ? Math.ceil(FARE.state / 2) : FARE.state}。錢櫃 N$ ${s.money}。`)} /></span></p>
            {s.sheets.some((x) => x.text) ? (
              s.sheets.filter((x) => x.text).map((x) => (
                <div className="card row" key={x.id}>
                  <span className="wrap"><U text={`“${x.text}”`} /></span>
                  {(["lender", "state"] as Flight[]).map((f) => (
                    <Btn silent key={f} onClick={() => { const n = s.pigeons.length; const before = s.money; sendPigeon(f, x.text!, null); if (s.money < before || s.pigeons.length > n) { s.sheets = s.sheets.filter((y) => y.id !== x.id); redraw(); } }}>
                      <U text={`${f === "lender" ? tr("LENDER", "同行") : tr("CITY-STATE", "外邦城")} N$ ${s.workers.includes("keeper") ? Math.ceil(FARE[f] / 2) : FARE[f]}`} />
                    </Btn>
                  ))}
                </div>
              ))
            ) : (
              <p className="card center-text">{t("givePaper")}</p>
            )}
            {s.pigeons.map((p) => (
              <article className="card" key={p.id}>
                <p className="letter-q"><U text={p.q} /></p>
                {p.a ? <Words keepYears text={p.a[i]} id={`pigeon${p.id}-${i}`} picked={picked} onPick={pick} /> : <p className="flying center-text" role="status">{t("flying")}...</p>}
              </article>
            ))}
            {recall}
          </div>
        </div>
      </Window>
    );
  else if (view?.kind === "sheet") {
    const sheet = s.sheets.find((x) => x.id === view.id);
    if (sheet)
      overlay = (
        <Window title={sheet.text ? t("typedPaper") : t("drawnPaper")} onClose={closeView} station className="sheet-window">
          <div className="scroll grow">
            <div className="station">
              <div className="paper held">
                {sheet.pixels ? <Bitmap pixels={sheet.pixels} className="drawing" /> : <Words typed text={sheet.text!} id={`sheet${sheet.id}`} picked={picked} onPick={pick} />}
                <Hands />
              </div>
              <div className="row center">
                <Btn silent onClick={() => tear(sheet.id)}>{t("tear")}</Btn>
              </div>
              {sheet.text && recall}
            </div>
          </div>
        </Window>
      );
  } else if (view?.kind === "proctor")
    overlay = (
      <Window title={tr("PROCTOR", "監考員")} onClose={closeView}>
        <div className="scroll grow">
          <div className="station center-text">
            <p>{tr("You looked away. Your paper has been taken and a new question set.", "你分心看別處了。試卷收回，換了一題。")}</p>
            <p>{tr(`Strike ${s.strikes} of ${shop.STRIKES}.`, `警告 ${s.strikes}／${shop.STRIKES}。`)}</p>
            <div className="row center"><Btn autoFocus onClick={closeView}>{tr("I UNDERSTAND", "我知道了")}</Btn></div>
          </div>
        </div>
      </Window>
    );

  const showLedger = (s.phase === "evening" && !(view?.kind === "customer" && s.outcome) && view?.kind !== "proctor") || view?.kind === "ledger";
  if (showLedger)
    overlay = (
      <Ledger lang={lang} shop={world} onHire={(id: WorkerId) => { shop.hire(world, id); sfx.equip(); redraw(); }}
        onNext={() => { shop.nextDay(world); sfx.splash(); open(null); }}
        onClose={s.phase === "evening" ? props.onMenu : closeView} />
    );

  const STATION_KEYS: Record<Station, string> = { customer: "1", library: "2", typewriter: "3", drawer: "4", abacus: "5", map: "6", chess: "7", jimmy: "8", lang: "9", khalid: "0", postman: "p", pigeon: "g", ledger: "l" };
  const stations: [Station, Pair, ReactNode][] = [
    ["customer", ["COUNTER", "櫃台"], <Icon name="play" />],
    ["library", ["LIBRARY", "藏書架"], <Art rows={bookArt("wiki")} />],
    ["typewriter", ["TYPEWRITER", "打字機"], <Icon name="pen" />],
    ["drawer", ["DRAWING", "繪圖桌"], <Art rows={PAPER_ART} />],
    ["abacus", ["ABACUS", "算盤"], <Art rows={ABACUS_ART} />],
    ["map", ["CITY MAP", "城市地圖"], <Icon name="home" />],
    ["chess", ["CHESS", "西洋棋"], <Icon name="hat" />],
    ["jimmy", ["MR. JIMMY", "吉米先生"], <Icon name="hat" />],
    ["khalid", ["KHALID", "哈立德"], <Icon name="hat" />],
    ["lang", ["MS. LANG", "郎女士"], <Icon name="hat" />],
    ["postman", ["POSTMAN", "郵差"], <Icon name="key" />],
    ...(mode === "easy" ? [["pigeon", ["PIGEONS", "信鴿"], <Icon name="pigeon" />] as [Station, Pair, ReactNode]] : []),
    ["ledger", ["LEDGER", "帳簿"], <Icon name="gear" />],
  ];
  const unread = s.pigeons.some((p) => p.a && !p.seen);
  const festivals = festivalsNow(s.day);
  const next = s.queue.find((c) => c.arrive > s.minutes);
  const roomState = {
    customers: line.map((c) => ({ id: c.id, look: c.look, grey: c.kind === "grey", paper: c.channel === "paper" })),
    staff: {
      jimmy: { task: s.staff.jimmy.task, job: !!s.staff.jimmy.job, mood: s.staff.jimmy.mood, book: s.staff.jimmy.book },
      lang: { task: s.staff.lang.task, job: !!s.staff.lang.job, mood: s.staff.lang.mood, book: s.staff.lang.book },
      khalid: { task: s.staff.khalid.task, job: !!s.staff.khalid.job, mood: s.staff.khalid.mood, book: s.staff.khalid.book },
    },
    reader: s.reader,
    unread,
    night: (s.minutes - shop.OPEN) / (shop.CLOSE - shop.OPEN),
    look: props.look,
    pigeons: shop.PIGEONS - s.pigeons.filter((p) => !p.a).length,
    emergency: s.emergency ? { kind: s.emergency.kind, grow: 1 - s.emergency.left / 75 } : null,
    ringing: s.call ? (s.call.from as people.StaffId | "store") : null,
    names: { jimmy: people.NAMES.jimmy[i], lang: people.NAMES.lang[i], khalid: people.NAMES.khalid[i] },
  };
  const openCustomer = (c: shop.Customer) => {
    if (c.channel === "jimmy" || c.channel === "lang" || c.channel === "khalid") return use(c.channel);
    sfx.open();
    if (s.call?.key === `c${c.id}`) s.call = null;
    open({ kind: "customer", id: c.id });
  };

  const docked = props.layout.desk && mode !== "mingle" && wing >= 92;
  const queue = mode !== "mingle" && (
    <section className={cx("card queue", docked && "docked")} style={docked ? ({ "--wing": wing } as React.CSSProperties) : undefined}>
      <p className="row">
        <span>{tr("QUEUE", "排隊")} {waiting.length}</span>
        <span><U text={`${tr("name", "名望")} ${s.rep}`} /></span>
      </p>
      <div className="callers scroll">
        {waiting.map((c, n) => (
          <button type="button" className={cx("row", "caller")} data-key={n === 0 ? "n" : undefined} key={c.id} onClick={() => { setSide(false); openCustomer(c); }}>
            <span>{c.name[i]}<small>{c.channel === "phone" ? tr("on the telephone", "來電中") : c.channel === "paper" ? tr("left a slip", "遞了字條") : c.channel === "jimmy" || c.channel === "lang" || c.channel === "khalid" ? tr(`calling ${people.NAMES[c.channel][0]}`, `打給${people.NAMES[c.channel][1]}`) : c === customer ? tr("at the counter", "在櫃台") : tr("waiting", "排隊中")}{c.from ? ` · ${place(c.from).name[i]}` : ""}</small></span>
            <span className={cx(c !== customer && c.leave - s.minutes <= 45 && "hurry")}>{c === customer ? <U text={`N$ ${c.q.price}`} /> : `${tr("till", "等到")} ${shop.clock(c.leave)}`}</span>
          </button>
        ))}
        {!waiting.length && <p className="center-text">{next ? tr("The shop is quiet.", "店裡很安靜。") : tr("Someone will be along.", "很快就有人來。")}</p>}
      </div>
      <div className="row center">
        <Btn silent data-key="x" onClick={() => { shop.closeShop(world); sfx.paper(); open(null); }}>{tr("CLOSE SHOP", "打烊")}</Btn>
      </div>
    </section>
  );
  const calling = !side && ((!docked && waiting.length > 0) || unread);

  return (
    <PickedText.Provider value={Object.fromEntries(s.picks.map((w) => [w.id, w.text]))}>
      <div className={cx("game", props.layout.wide ? "wide" : "stack", props.layout.tight && "tight", props.layout.desk && "desk", side ? "side-open" : "side-shut")}>
        <header className="top hud-bar">
          <span className="turn">
            <span>{nadirDate(s.day)[i]}</span>
            {mode === "mingle" ? <span>{tr("MINGLE · free day", "閒聚・休息日")}</span> : <span className="clock">{shop.clock(s.minutes)}</span>}
            <span className="till"><U text={`N$ ${s.money}`} /></span>
            {mode !== "mingle" && <span className={cx(waiting.length > 2 && "hurry")}>{tr("QUEUE", "排隊")} {waiting.length}</span>}
          </span>
          {props.layout.titled && <h1 className="brand">{t("title")}</h1>}
        </header>
        <div className="board">
          <main className="stage" ref={stage}>
            <ShopRoom
              label={tr("Your Lender: walk about with the arrow keys or tap. Library, counter, desks, your lenders and the POSTman upstairs.", "你的知識行：用方向鍵或點按走動。藏書架、櫃台、書桌、知識行員，以及樓上的郵差。")}
              speed={props.settings.walk}
              frozen={!!view || s.phase !== "open" || props.paused}
              goTo={goTo}
              onUse={use}
              state={roomState}
            />
          </main>
          {docked && queue}
          <div className="map-foot">
            <div className={cx("caption", !s.ticker && "idle")}>{ticker}</div>
            <Btn silent className={cx("catalogue-fab", calling && "calls")} data-key="b" aria-expanded={side} aria-controls="sidebar" onClick={() => showSide(!side)}>
              <Art rows={CATALOGUE_ART} />{side ? tr("SHUT DRAWER", "收起目錄") : tr("CATALOGUE", "目錄櫃")}
              {!side && !docked && mode !== "mingle" && waiting.length > 0 && <b className="badge">{waiting.length}</b>}
            </Btn>
          </div>
          {side && <div className="scrim" onPointerDown={() => showSide(false)} />}
          {/* always filed, only sometimes pulled out, so every shortcut key keeps working */}
          <aside className={cx("side", side && "out")} id="sidebar" aria-label={tr("Card catalogue", "目錄櫃")}>
            <div className="side-head">
              <h2>{tr("CARD CATALOGUE", "目錄櫃")}</h2>
              <span data-nokey><Btn mini aria-label={tr("Shut the drawer", "收起目錄")} onClick={() => showSide(false)}><Icon name="close" /></Btn></span>
            </div>
            <div className="cab-tabs" role="tablist" data-nokey>
              {([["places", tr("PLACES", "店內")], ["desk", tr("MY DESK", "案頭")]] as const).map(([id, name]) => (
                <button type="button" role="tab" key={id} className={cx("cab-tab", leaf === id && "on")} aria-selected={leaf === id} onClick={() => { sfx.click(); setLeaf(id); }}>
                  {name}
                  {id === "desk" && !docked && mode !== "mingle" && waiting.length > 0 && <b>{waiting.length}</b>}
                </button>
              ))}
            </div>
            {/* both leaves share one spot, so turning between them never moves the drawer */}
            <div className="side-body scroll">
              <div className={cx("cab-page", leaf === "places" && "on")}>
                <nav className="stations" aria-label={tr("Stations", "店內設施")}>
                  {mode === "mingle" && <Btn silent data-key="m" className="team-card" onClick={() => { sfx.open(); open({ kind: "team" }); }}><Icon name="hat" />{tr("TEAM TALK", "全體聊天")}</Btn>}
                  {stations.filter(([id]) => mode !== "mingle" || (id !== "customer" && id !== "ledger")).map(([id, name, icon]) => (
                    <Btn silent key={id} data-key={STATION_KEYS[id]} className={cx(id === "customer" && waiting.length > 0 && "calls", id === "pigeon" && unread && "calls")} onClick={() => { setSide(false); walkTo(id); }}>{icon}{name[i]}</Btn>
                  ))}
                </nav>
              </div>
              <div className={cx("cab-page", leaf === "desk" && "on")}>
                {!docked && queue}
                <section className="memo">
                  {memory}
                  {s.marked.length > 0 && <div className="row center"><Btn silent data-key="f" onClick={forget}>{tr("FORGET", "遺忘")}</Btn></div>}
                </section>
                <section className="group">
                  <h2>{t("inventory")}</h2>
                  <div className="cells">
                    {Array.from({ length: shop.SHEETS }, (_, n) => {
                      const sheet = s.sheets[n];
                      return (
                        <div className="cell" key={n}>
                          {sheet && (
                            <button type="button" className="item" aria-label={sheet.text ?? t("drawnPaper")} onClick={() => { sfx.paper(); open({ kind: "sheet", id: sheet.id }); }}>
                              <Art rows={PAPER_ART} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
                <nav className="row center cab-menu" data-nokey>
                  <Btn onClick={props.onMenu}><Icon name="home" />{t("menu")}</Btn>
                  <Btn onClick={props.onSetup}><Icon name="gear" />{t("setup")}</Btn>
                  <Btn onClick={restart}><Icon name="again" />{t("restart")}</Btn>
                </nav>
              </div>
            </div>
          </aside>
        </div>
        {overlay}
        {s.phase === "open" && s.call && !(view && "kind" in view && (view.kind === s.call.key || (view.kind === "customer" && `c${view.id}` === s.call.key))) && (
          <div className="ring" role="alert" ref={ringRef}>
            <p><U text={s.call.line[i]} /></p>
            <span className="row center">
              <Btn silent data-key="y" onClick={answerCall}>{tr("ANSWER", "接聽")}</Btn>
              <Btn silent data-key="j" onClick={() => { s.call = null; sfx.click(); redraw(); }}>{tr("LATER", "稍後")}</Btn>
            </span>
          </div>
        )}
        {s.phase === "morning" && (
          <div className="end">
            <Fit className="fill">
              <div className="splash">
                <div className="title-card">
                  <p>{mode === "mingle" ? tr("MINGLE · a free day", "閒聚・休息日") : <>{tr(`DAY ${s.day}`, `第 ${s.day} 天`)} · {mode === "easy" ? tr("EASY", "輕鬆") : tr("QUIRKY", "奇趣")}</>}</p>
                  <h2 className="big-text"><PixelText text={nadirDate(s.day)[i]} /></h2>
                  <p>{tr("Nadir City, Republic of Nadir", "納迪爾共和國・納迪爾城")}</p>
                </div>
                {festivals.length > 0 && <p className="festive">{tr("In the air: ", "節日將近：")}{festivals.map((f) => FESTIVAL_NAME[f][i]).join(tr(", ", "、"))}</p>}
                {s.news.map((n, k) => <p className="bulletin" key={k}><U text={n[i]} /></p>)}
                <p className="bulletin">{mode === "mingle"
                  ? tr("No customers today. Talk with your team, plan, read the books. They will remember.", "今天沒有客人。和團隊聊天、訂計劃、翻翻書。他們會記得的。")
                  : mode === "quirky"
                  ? <U text={tr("Proctored shift. No pigeons, no help, no pasting. Leave this window three times and the shop shuts.", "監考班次。沒有鴿子、沒有幫手、不能貼上。離開本視窗三次就關店。")} />
                  : <U text={tr("The clock runs and they keep coming. Serve them before they give up. A question pays N$ 1 to N$ 20.", "時鐘不停，客人不斷。趁他們放棄之前招呼好。每題 N$ 1 到 N$ 20。")} />}</p>
                <div className="row center">
                  <Btn big autoFocus onClick={() => { s.phase = "open"; sfx.bell(); redraw(); }}><Icon name="play" />{mode === "mingle" ? tr("COME IN", "進店") : tr("OPEN SHOP", "開門營業")}</Btn>
                  <Btn data-nokey onClick={props.onMenu}><Icon name="home" />{t("menu")}</Btn>
                </div>
              </div>
            </Fit>
          </div>
        )}
        {s.phase === "over" && (
          <div className="end">
            <Fit className="fill">
              <div className="splash">
                <h2 className="big-text"><PixelText text={t("gameOver")} /></h2>
                <p><U text={tr("The rent came due and the till was empty. Your Lender is shuttered.", "房租到期，錢櫃空了。你的知識行拉下了鐵門。")} /></p>
                <Btn big autoFocus onClick={restart}>{t("tryAgain")}</Btn>
              </div>
            </Fit>
          </div>
        )}
      </div>
    </PickedText.Provider>
  );
}
