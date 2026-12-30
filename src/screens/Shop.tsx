// The Lender: a shop floor, a library, an abacus, a chess board, and a queue.
import { useEffect, useRef, useState, type ReactNode } from "react";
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
import { FESTIVAL_NAME, festivalsNow, nadirDate, type WorkerId } from "../game/nadir";
import * as shop from "../game/shop";
import { PROCTORED, postmanReply } from "../game/postman";
import { FARE, ask, fetchAnswer, type Flight } from "../game/pigeon";
import type { Chess } from "../game/chess";
import NumberBook from "../ui/NumberBook";
import Book, { WikiBook } from "../ui/Book";
import UnitBook from "../ui/UnitBook";
import Typewriter from "../ui/Typewriter";
import Drawer, { Bitmap } from "../ui/Drawer";
import Abacus, { ABACUS_ART } from "../ui/Abacus";
import Postman from "../ui/Postman";
import Counter from "../ui/Counter";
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
  | { kind: "library" | "typewriter" | "drawer" | "postman" | "customer" | "abacus" | "chess" | "map" | "pigeon" | "ledger" | "proctor" };

const BOOK_BODY = [".XXXXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XXXXXXXXXXX.", "X..........X", ".XXXXXXXXXX."];
const GLOBE = ["..XXX..", ".X.X.X.", "X..X..X", "XXXXXXX", "X..X..X", ".X.X.X.", "..XXX.."];
const bookArt = (op: BookId) => {
  const [mark, left, top] = op === "wiki" ? [GLOBE, 3, 1] : [DROP_MARKS[op], 5, 2];
  return BOOK_BODY.map((r, y) => [...r].map((c, x) => (mark[y - top]?.[x - left] === "X" ? "." : c)).join(""));
};
const PAPER_ART = [".XXXXXXXX...", ".X......XX..", ".X......XXX.", ".X.XXXX...X.", ".X........X.", ".X.XXXXXX.X.", ".X........X.", ".X.XXXXX..X.", ".X........X.", ".X.XXX....X.", ".X........X.", ".XXXXXXXXXX."];
const REMEMBER_ART = ["..XXXX..", ".X.XX.X.", "XXX..XXX", "X.XXXX.X", "XXX..XXX", ".X.XX.X.", "..XXXX..", "...XX..."];
const SHELF_NAMES: Record<string, Pair> = { map: ["city map", "城市地圖"], chess: ["chess board", "棋盤"], drawer: ["drawing desk", "繪圖桌"] };
const slotOf = (mode: shop.Mode) => (mode === "easy" ? 10 : 11);

type Props = {
  mode: shop.Mode;
  settings: Settings;
  look: Look;
  paused: boolean;
  onMenu: () => void;
  onRestart: () => void;
  onSetup: () => void;
  layout: { wide: boolean; labels: boolean; titled: boolean; tight: boolean };
};

export default function ShopScreen(props: Props) {
  const { mode } = props;
  const lang = props.settings.lang;
  const i = lang === "zh" ? 1 : 0;
  const t = (k: string, ...a: (string | number)[]) => translate(lang, k, ...a);
  const tr = (en: string, zh: string) => (i ? zh : en);
  const [, setVersion] = useState(0);
  const redraw = () => setVersion((v) => v + 1);

  const state = useRef<(shop.Shop & { view: View; picks: { id: string; text: string }[] }) | null>(null);
  if (!state.current) {
    const fresh = shop.newShop(mode);
    const saved = loadRun<shop.Shop>(slotOf(mode));
    const base = saved && Array.isArray(saved.queue) && saved.mode === mode ? { ...fresh, ...saved, pages: { ...fresh.pages, ...saved.pages } } : fresh;
    state.current = { ...base, view: null, picks: [] };
  }
  const s = state.current;

  const live = useRef(props);
  live.current = props;
  const timers = useRef<number[]>([]);
  const aborts = useRef(new Set<AbortController>());
  const dead = useRef(false);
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
    shop.spend(s, 10);
    sfx.paper();
    open({ kind: "book", op });
  };
  const use = (station: Station) => {
    if (s.phase !== "open" || live.current.paused) return;
    sfx.open();
    if (station === "map") shop.spend(s, 5);
    if (station === "pigeon") {
      if (mode === "quirky") return deny("No pigeons in a proctored shift.", "監考班次不准放鴿子。");
      s.pigeons.forEach((p) => p.a && (p.seen = true));
    }
    open({ kind: station });
  };
  const walkTo = (station: Station) => {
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
  const head = () => shop.present(s)[0] ?? null;
  const resolveAnswer = (given: { text?: string; pixels?: boolean[] }, sheetId?: number) => {
    const c = head();
    if (!c || s.outcome) return;
    if (sheetId !== undefined) s.sheets = s.sheets.filter((x) => x.id !== sheetId);
    shop.answer(s, c, given);
    s.marked = [];
    s.picks = [];
    (s.outcome!.good ? sfx.retrieve : sfx.deny)();
    s.ticker = s.outcome!.line;
    redraw();
  };
  const refuse = () => {
    const c = head();
    if (!c || s.outcome) return;
    shop.refuse(s, c);
    sfx.tear();
    redraw();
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
    shop.spend(s, flight === "lender" ? 30 : 45);
    redraw();
    fly(bird);
  };

  // ---------------------------------------------------------- the POSTman
  const reply = (letter: shop.Letter) => {
    const ctl = controller();
    const answer = mode === "quirky" ? Promise.resolve(PROCTORED) : postmanReply(canonical(letter.q), live.current.settings.lang === "zh", ctl.signal);
    Promise.all([answer, new Promise((r) => later(() => r(null), [900, 550, 250][live.current.settings.think - 1]))])
      .then(([a]) => {
        if (gone(ctl)) return;
        s.letters = s.letters.map((l) => (l.id === letter.id ? { ...l, a } : l));
        sfx.paper();
        redraw();
      })
      .catch(() => {})
      .finally(() => aborts.current.delete(ctl));
  };
  const handPostman = (id: string) => {
    const sheet = s.sheets.find((x) => String(x.id) === id);
    if (!sheet?.text) return;
    if (s.letters.some((l) => !l.a)) return deny("the Postman is still writing", "郵差還在寫上一封");
    const letter: shop.Letter = { id: s.nextId++, q: sheet.text, a: null };
    s.sheets = s.sheets.filter((x) => x !== sheet);
    s.letters = [...s.letters.slice(-3), letter];
    s.picks = [];
    say("handed a sheet to the Postman", "把打字稿交給了郵差");
    sfx.paper();
    shop.spend(s, 10);
    redraw();
    reply(letter);
  };

  // ---------------------------------------------------------- effects
  const invite = () => {
    if (mode !== "easy") return;
    const ctl = controller();
    shop.inviteStranger(ctl.signal).catch(() => {}).finally(() => aborts.current.delete(ctl));
  };
  const replyRef = useRef(reply);
  replyRef.current = reply;
  const flyRef = useRef(fly);
  flyRef.current = fly;
  useEffect(() => {
    dead.current = false;
    playMusic(mode === "easy" ? "l1" : "l2");
    s.pigeons.filter((p) => !p.a).forEach((p) => flyRef.current(p));
    s.letters.filter((l) => !l.a).forEach((l) => replyRef.current(l));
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
  close.current = closeView;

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
      if (shop.caught(s)) {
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

  // ---------------------------------------------------------- shared pieces
  const waiting = shop.present(s);
  const customer = waiting[0] ?? null;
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
        <Btn silent disabled={!s.picks.length} onClick={remember}><Art rows={REMEMBER_ART} />{t("remember")}</Btn>
        <Btn silent disabled={!s.marked.length} onClick={forget}>{tr("FORGET", "遺忘")}</Btn>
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
      <Window title={tr("THE LIBRARY", "藏書架")} onClose={closeView} station>
        <div className="scroll grow">
          <div className="station">
            <p className="center-text"><U text={tr("Opening a book takes 10 min.", "翻開一本書要 10 min。")} /></p>
            <div className="library">
              {BOOKS.map((op) => (
                <Btn silent key={op} className="tome" onClick={() => openBook(op)}>
                  <Art rows={bookArt(op)} n={2} />
                  <span>{op === "wiki" ? t("wiki") : bookName(lang, op)}</span>
                </Btn>
              ))}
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
  else if (view?.kind === "postman")
    overlay = (
      <Postman lang={lang} look={props.look} letters={s.letters} papers={s.sheets.filter((x) => x.text).map((x) => ({ id: String(x.id), text: x.text! }))} picked={picked} onPick={pick} onHand={handPostman} onClose={closeView}>
        {mode === "quirky" && <p className="card center-text">{PROCTORED[i]}</p>}
        {recall}
      </Postman>
    );
  else if (view?.kind === "customer")
    overlay = (
      <Counter lang={lang} customer={customer} outcome={s.outcome} sheets={s.sheets} picked={picked} marked={localize(markedText())} money={s.money} pigeons={mode === "easy"} keeper={s.workers.includes("keeper")} hint={hint} onPick={pick}
        onHand={(sheet) => resolveAnswer(sheet, sheet.id)} onSay={() => resolveAnswer({ text: markedText() })} onRefuse={refuse}
        onPigeon={(f) => customer && sendPigeon(f, customer.q.text[i], customer.q)}
        onNext={() => { s.outcome = null; sfx.paper(); open(null); invite(); }} onClose={closeView}>
        {!s.outcome && s.pigeons.filter((p) => p.source && customer && p.source.text[0] === customer.q.text[0]).map((p) => (
          <article className="card" key={p.id}>
            {p.a ? <Words keepYears text={p.a[i]} id={`pigeon${p.id}-${i}`} picked={picked} onPick={pick} /> : <p className="flying center-text" role="status">{t("flying")}...</p>}
          </article>
        ))}
        {!s.outcome && recall}
      </Counter>
    );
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
      <Window title={t("pigeon")} onClose={closeView} wide station>
        <div className="scroll grow">
          <div className="station">
            <div className="encounter">
              <Loft home={shop.PIGEONS - s.pigeons.filter((p) => !p.a).length} total={shop.PIGEONS} away={s.pigeons.some((p) => !p.a)} label={`${shop.PIGEONS - s.pigeons.filter((p) => !p.a).length}/${shop.PIGEONS}`} />
            </div>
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
        <Window title={sheet.text ? t("typedPaper") : t("drawnPaper")} onClose={closeView} station>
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
      <Ledger lang={lang} shop={s} onHire={(id: WorkerId) => { shop.hire(s, id); sfx.equip(); redraw(); }}
        onNext={() => { shop.nextDay(s); sfx.splash(); open(null); }}
        onClose={s.phase === "evening" ? props.onMenu : closeView} />
    );

  const stations: [Station, Pair, ReactNode][] = [
    ["customer", ["COUNTER", "櫃台"], <Icon name="play" />],
    ["library", ["LIBRARY", "藏書架"], <Art rows={bookArt("wiki")} />],
    ["typewriter", ["TYPEWRITER", "打字機"], <Icon name="pen" />],
    ["drawer", ["DRAWING", "繪圖桌"], <Art rows={PAPER_ART} />],
    ["abacus", ["ABACUS", "算盤"], <Art rows={ABACUS_ART} />],
    ["map", ["CITY MAP", "城市地圖"], <Icon name="home" />],
    ["chess", ["CHESS", "西洋棋"], <Icon name="hat" />],
    ["postman", ["POSTMAN", "郵差"], <Icon name="key" />],
    ...(mode === "easy" ? [["pigeon", ["PIGEONS", "信鴿"], <Icon name="pigeon" />] as [Station, Pair, ReactNode]] : []),
    ["ledger", ["LEDGER", "帳簿"], <Icon name="gear" />],
  ];
  const unread = s.pigeons.some((p) => p.a && !p.seen);
  const festivals = festivalsNow(s.day);
  const next = s.queue.find((c) => c.arrive > s.minutes);

  return (
    <PickedText.Provider value={Object.fromEntries(s.picks.map((w) => [w.id, w.text]))}>
      <div className={cx("game", props.layout.wide ? "wide" : "stack", props.layout.tight && "tight")}>
        <header className="top">
          {props.layout.titled && <h1 className="brand">{t("title")}</h1>}
          <span className="turn">
            <span>{nadirDate(s.day)[i]}</span>
            <span className="clock">{shop.clock(s.minutes)}</span>
            <span className="till"><U text={`N$ ${s.money}`} /></span>
          </span>
          <nav>
            <Btn aria-label={t("menu")} onClick={props.onMenu}><Icon name="home" />{props.layout.labels && t("menu")}</Btn>
            <Btn aria-label={t("setup")} onClick={props.onSetup}><Icon name="gear" />{props.layout.labels && t("setup")}</Btn>
            <Btn aria-label={t("restart")} onClick={restart}><Icon name="again" />{props.layout.labels && t("restart")}</Btn>
          </nav>
        </header>
        <div className="board">
          <main className="stage">
            <ShopRoom
              label={tr("Your Lender: library, counter, desks, chess board and abacus", "你的知識行：藏書架、櫃台、書桌、棋盤和算盤")}
              speed={props.settings.walk}
              frozen={!!view || s.phase !== "open" || props.paused}
              goTo={goTo}
              onUse={use}
              state={{ customers: waiting.map((c) => ({ look: c.look, grey: c.kind === "grey" })), unread, night: (s.minutes - shop.OPEN) / (shop.CLOSE - shop.OPEN), look: props.look }}
            />
            {ticker}
            {memory}
            {s.marked.length > 0 && <div className="row center"><Btn silent onClick={forget}>{tr("FORGET", "遺忘")}</Btn></div>}
          </main>
          <aside className="side">
            <section className="card queue">
              <p className="row">
                <span>{tr("QUEUE", "排隊")} {waiting.length}</span>
                <span><U text={`${tr("name", "名望")} ${s.rep}`} /></span>
              </p>
              {waiting.map((c, n) => (
                <p className="row" key={c.id}>
                  <span>{c.name[i]}</span>
                  <span className={cx(n > 0 && c.leave - s.minutes <= 45 && "hurry")}>{n ? `${tr("till", "等到")} ${shop.clock(c.leave)}` : <U text={`N$ ${c.q.price}`} />}</span>
                </p>
              ))}
              {!waiting.length && <p className="center-text">{next ? tr("The shop is quiet.", "店裡很安靜。") : tr("That is everyone for today.", "今天的客人都走了。")}</p>}
              <div className="row center">
                {!waiting.length && next && <Btn onClick={() => { shop.waitForNext(s); sfx.bell(); redraw(); }}>{tr("WAIT", "等一等")}</Btn>}
                <Btn silent onClick={() => { shop.closeShop(s); sfx.paper(); open(null); }}>{tr("CLOSE SHOP", "打烊")}</Btn>
              </div>
            </section>
            <nav className="stations" aria-label={tr("Stations", "店內設施")}>
              {stations.map(([id, name, icon]) => (
                <Btn silent key={id} className={cx(id === "customer" && waiting.length > 0 && "calls", id === "pigeon" && unread && "calls")} onClick={() => walkTo(id)}>{icon}{name[i]}</Btn>
              ))}
            </nav>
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
          </aside>
        </div>
        {overlay}
        {s.phase === "morning" && (
          <div className="end">
            <Fit className="fill">
              <div className="splash">
                <div className="title-card">
                  <p>{tr(`DAY ${s.day}`, `第 ${s.day} 天`)} · {mode === "easy" ? tr("EASY", "輕鬆") : tr("QUIRKY", "奇趣")}</p>
                  <h2 className="big-text"><PixelText text={nadirDate(s.day)[i]} /></h2>
                  <p>{tr("Nadir City, Republic of Nadir", "納迪爾共和國・納迪爾城")}</p>
                </div>
                {festivals.length > 0 && <p className="festive">{tr("In the air: ", "節日將近：")}{festivals.map((f) => FESTIVAL_NAME[f][i]).join(tr(", ", "、"))}</p>}
                {s.news.map((n, k) => <p className="bulletin" key={k}><U text={n[i]} /></p>)}
                <p className="bulletin">{mode === "quirky"
                  ? <U text={tr("Proctored shift. No pigeons, no help, no pasting. Leave this window three times and the shop shuts.", "監考班次。沒有鴿子、沒有幫手、不能貼上。離開本視窗三次就關店。")} />
                  : <U text={tr("Serve the queue before 18:00. A question pays N$ 1 to N$ 20.", "在 18:00 前招呼客人。每題 N$ 1 到 N$ 20。")} />}</p>
                <div className="row center">
                  <Btn big autoFocus onClick={() => { s.phase = "open"; sfx.bell(); redraw(); }}><Icon name="play" />{tr("OPEN SHOP", "開門營業")}</Btn>
                  <Btn onClick={props.onMenu}><Icon name="home" />{t("menu")}</Btn>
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
