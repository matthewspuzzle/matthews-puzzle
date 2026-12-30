// The Standard Units Book. It handles like the arithmetic books: up and down run
// through the first number, left and right turn to another unit, and every row
// can be picked.
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { bookName, translate, type Lang } from "../game/i18n";
import { ONE, format } from "../game/num";
import { localize } from "../game/locale";
import { sfx } from "../game/audio";
import { CATEGORIES, MST, MST_FORMAT, convert, toStandardTime, plain, power, prefixed, symbol, unitName, variants, type Variant } from "../game/units";
import Fit from "./Fit";
import Hands from "./scenes/Hands";
import { sideRoom } from "./Book";
import { Btn, Icon, cx, useDoublePress, type PickFn } from "./kit";
import { Sym, U } from "./Units";

export type UnitPage = { cat: string; from: string; to: string; stepA: bigint; row: bigint };
export const newUnitPage = (): UnitPage => ({ cat: "length", from: "m", to: "ft", stepA: ONE, row: 0n });

/** "WK:DD:HH:MM:SS:mmm", free to break after any colon on a narrow page. */
const MST_MARK = <Sym>{MST_FORMAT.map((place, i) => <Fragment key={place}>{i > 0 && <>:<wbr /></>}{place}</Fragment>)}</Sym>;

type Props = {
  lang: Lang;
  state: UnitPage;
  picked: string[];
  onPick: PickFn;
  onClose: () => void;
  onDrop: () => void;
  onTurnTo: () => void;
  children: ReactNode;
};

type Tab = "from" | "to" | "number";
/** Where the contents are open: a list of quantities, of units, or of one unit's prefixes. */
type Toc = { tab: Tab; cat: string | null; unit: string | null };

/** The pair on show, looked up afresh so held buttons never work from a stale page. */
function open(st: UnitPage) {
  const cat = CATEGORIES.find((c) => c.id === st.cat) ?? CATEGORIES[1];
  const list = variants(cat);
  const from = list.find((v) => v.key === st.from) ?? list[0];
  const at = Math.max(0, list.findIndex((v) => v.key === st.to));
  return { cat, list, from, at, fromAt: list.indexOf(from) };
}

export default function UnitBook(p: Props) {
  const t = (k: string) => translate(p.lang, k);
  const zh = p.lang === "zh" ? 1 : 0;
  const [, setTick] = useState(0);
  const redraw = () => setTick((v) => v + 1);
  const [toc, setToc] = useState<Toc | null>(null);
  const [path, setPath] = useState<bigint[]>([]);
  const [tocStart, setTocStart] = useState(0n);
  const [rows, setRows] = useState(8);
  const pages = useRef<HTMLDivElement>(null);
  const hold = useRef<{ t: number; n: number }>({ t: 0, n: 0 });
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const st = p.state;
  const { cat, list, from, at, fromAt } = open(st);
  // Matthew's Standard Time has one target, so its pages turn through the first unit instead
  const standard = cat.id === MST;
  const pressedTwice = useDoublePress();

  useEffect(() => {
    const el = pages.current!;
    const ro = new ResizeObserver(() => {
      const row = el.querySelector<HTMLElement>(".eq-probe")?.offsetHeight || 48;
      setRows(Math.max(3, Math.floor(el.clientHeight / row) - 1));
      redraw();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // text wraps, so a row may be taller than the probe: never show a cut one
  useLayoutEffect(() => {
    pages.current!.querySelectorAll<HTMLElement>(".leaf").forEach((leaf) => {
      const bottom = leaf.getBoundingClientRect().bottom;
      leaf.querySelectorAll<HTMLElement>(".eq").forEach((row) => {
        row.style.visibility = row.getBoundingClientRect().bottom > bottom + 1 ? "hidden" : "";
      });
    });
  });

  // each new list of the contents starts at its top
  const contents = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (contents.current) contents.current.scrollTop = 0;
  }, [toc?.tab, toc?.cat, toc?.unit, path.length]);

  const moveRow = (d: number) => {
    if (toc) return;
    const next = st.row + BigInt(d);
    st.row = next < 0n ? 0n : next;
    redraw();
  };
  /** One spread along: two units, round and round the whole quantity. */
  const moveEntry = (d: number) => {
    const now = open(st);
    const n = now.list.length;
    const step = (i: number) => now.list[(((i + Math.sign(d) * 2) % n) + n) % n].key;
    if (now.cat.id === MST) st.from = step(now.fromAt);
    else st.to = step(now.at);
    sfx.paper();
    redraw();
  };

  const stop = () => window.clearTimeout(hold.current.t);
  useEffect(() => stop, []);
  const repeat = (fn: (mult: number) => void) => {
    stop();
    hold.current.n = 0;
    const tick = () => {
      const n = hold.current.n++;
      fn(Math.min(100000, 10 ** Math.floor(n / 14)));
      if (n % 3 === 0) sfx.slide(0.4);
      hold.current.t = window.setTimeout(tick, n ? 70 : 340);
    };
    tick();
  };

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    const map: Record<string, () => void> = {
      ArrowLeft: () => moveEntry(-1),
      ArrowRight: () => moveEntry(1),
      ArrowUp: () => moveRow(-1),
      ArrowDown: () => moveRow(1),
      PageUp: () => moveRow(-10),
      PageDown: () => moveRow(10),
    };
    if (map[e.key] && !toc) { e.preventDefault(); map[e.key](); }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const nav = (label: ReactNode, fn: (m: number) => void, aria: string) => (
    <Btn silent aria-label={aria} onPointerDown={() => repeat(fn)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      {label}
    </Btn>
  );

  const show = (next: Toc | null) => {
    sfx.paper();
    setPath([]);
    setToc(next);
  };

  // ---------------------------------------------------------- contents
  const choose = (v: Variant, catId: string) => {
    if (catId === MST) {
      // nothing more to choose: there is only the one written form to turn into
      st.cat = catId;
      st.from = v.key;
      show(null);
    } else if (toc!.tab === "to") {
      st.to = v.key;
      show(null);
    } else {
      // a new first unit leads on to the second; another quantity needs a new one
      if (catId !== st.cat) {
        st.cat = catId;
        st.from = v.key;
        st.to = variants(CATEGORIES.find((c) => c.id === catId)!).find((o) => o.key !== v.key)?.key ?? v.key;
      } else st.from = v.key;
      show({ tab: "to", cat: catId, unit: null });
    }
    redraw();
  };

  const line = (key: string, label: string, mark: ReactNode, onClick: () => void, current: boolean, more?: () => void) => (
    <div className="toc-row" key={key}>
      <button type="button" className={cx("toc-step", current && "current")} aria-current={current || undefined} onClick={onClick}>
        <span><U text={label} /></span>
        <i />
        {mark && <b>{mark}</b>}
      </button>
      {more && (
        <Btn silent mini aria-label={`${t("openSection")} ${label}`} onClick={more}>
          <Icon name="right" />
        </Btn>
      )}
    </div>
  );

  const unitList = () => {
    const tab = toc!.tab;
    const shown = tab === "to" ? cat : CATEGORIES.find((c) => c.id === toc!.cat);
    const unit = shown?.units.find((u) => u.id === toc!.unit);
    const chosen = shown?.id === st.cat ? (tab === "from" ? from.key : list[at].key) : "";
    const entry = (v: Variant, more?: () => void) =>
      line(v.key, localize(unitName(v, p.lang)), <><Sym>{symbol(v, p.lang)}</Sym>{v.prefix && unit ? ` ${power(v)}` : ""}</>, () => choose(v, shown!.id), v.key === chosen, more);
    return (
      <>
        <div className="row start">
          {(unit || (shown && tab === "from")) && (
            <Btn silent onClick={() => show({ tab, cat: unit ? shown!.id : null, unit: null })}>{t("back")}</Btn>
          )}
          <span className="wrap"><U text={unit ? `${shown!.name[zh]} · ${localize(unitName(plain(unit), p.lang))}` : shown ? shown.name[zh] : t("unitKinds")} /></span>
        </div>
        <div className="unit-list">
          {tab === "to" && standard
            ? line(MST, cat.name[zh], MST_MARK, () => show(null), true)
            : !shown
            ? CATEGORIES.map((c) => line(c.id, c.name[zh], String(variants(c).length), () => show({ tab, cat: c.id, unit: null }), c.id === st.cat))
            : unit
              ? [plain(unit), ...prefixed(unit)].map((v) => entry(v))
              : shown.units.map((u) => entry(plain(u), u.p && (() => show({ tab, cat: shown.id, unit: u.id }))))}
        </div>
      </>
    );
  };

  // the same number contents as the arithmetic books
  const depth = path.length;
  const numberRow = (v: bigint, deeper: boolean) => (
    <div className="toc-row" key={String(v)}>
      <button type="button" className="toc-step" disabled={v === 0n} onClick={() => { st.stepA = v; show(null); redraw(); }}>
        <span>{localize(format(v))}</span>
        <i />
      </button>
      {deeper && (
        <Btn silent mini aria-label={t("openSection")} onClick={() => { sfx.paper(); setPath([...path, v]); }}>
          <Icon name="right" />
        </Btn>
      )}
    </div>
  );
  const numberList = () => (
    <>
      <p className="center-text">{t("stepNow")} {localize(format(st.stepA))}</p>
      <div className="row">
        {depth > 0 && <Btn silent onClick={() => { sfx.paper(); setPath(path.slice(0, -1)); }}>{t("back")}</Btn>}
        <span>{depth === 0 ? t("whole") : `${localize(format(path[depth - 1]))} …`}</span>
        {depth === 0 && (
          <span className="row">
            <Btn mini silent aria-label={t("up")} onClick={() => { sfx.slide(0.3); setTocStart((s) => (s > 8n ? s - 8n : 0n)); }}><Icon name="up" /></Btn>
            <Btn mini silent aria-label={t("down")} onClick={() => { sfx.slide(0.6); setTocStart((s) => s + 8n); }}><Icon name="down" /></Btn>
          </span>
        )}
      </div>
      <div className="unit-list numbers">
        {depth === 0
          ? Array.from({ length: 10 }, (_, i) => numberRow((tocStart + BigInt(i)) * ONE, true))
          : Array.from({ length: 10 }, (_, i) => numberRow(path[depth - 1] + BigInt(i) * 10n ** BigInt(10 - depth), depth < 10))}
      </div>
    </>
  );

  // ---------------------------------------------------------- pages
  /** As with words: one press takes the numbers alone, two quick ones take their units too. */
  const row = (n: number, source: Variant, id: string, bare: string | null, whole: string, result: ReactNode) => {
    const order = p.picked.indexOf(id);
    return (
      <button type="button" key={n} className={cx("eq", order >= 0 && "picked")} aria-pressed={order >= 0} disabled={bare === null} onClick={() => {
        if (bare === null) return;
        if (pressedTwice(id)) p.onPick(id, whole, true);
        else p.onPick(id, bare);
      }}>
        <span>{localize(format((st.row + BigInt(n)) * st.stepA))} <Sym>{localize(symbol(source, p.lang))}</Sym></span>
        <span>{result}</span>
        {order >= 0 && p.picked.length > 1 && <b className="order">{order + 1}</b>}
      </button>
    );
  };

  const standardLeaf = (source: Variant) => (
    <div className="leaf" key={source.key}>
      <h3>
        <span><Sym>{localize(symbol(source, p.lang))}</Sym> → {MST_MARK}</span>
        <small><U text={localize(unitName(source, p.lang))} /> → {cat.name[zh]}</small>
      </h3>
      {Array.from({ length: rows }, (_, n) => {
        const a = (st.row + BigInt(n)) * st.stepA;
        const r = toStandardTime(a, source);
        return row(n, source, `units:${MST}:${source.key}:${a}`, r.places.map(([v]) => v).join(":"), r.places.map((v) => v.join(" ")).join(" "), (
          <>
            {r.exact ? "=" : "≈"}
            {/* a narrow page breaks between places, never between a number and its unit */}
            {r.places.map(([v, sym]) => <Fragment key={sym}> <span className="nowrap">{localize(v)} <Sym>{sym}</Sym></span></Fragment>)}
          </>
        ));
      })}
    </div>
  );

  const leaf = (to: Variant) => (
    <div className="leaf" key={to.key}>
      <h3>
        <span><Sym>{localize(symbol(from, p.lang))}</Sym> → <Sym>{localize(symbol(to, p.lang))}</Sym></span>
        <small><U text={localize(unitName(from, p.lang))} /> → <U text={localize(unitName(to, p.lang))} /></small>
      </h3>
      {Array.from({ length: rows }, (_, n) => {
        const a = (st.row + BigInt(n)) * st.stepA;
        const r = convert(a, from, to);
        return row(n, from, `units:${st.cat}:${from.key}:${to.key}:${a}`, r ? r.value : null, r ? `${r.value} ${symbol(to, p.lang)}` : "",
          r ? <>{r.exact ? "=" : "≈"} {localize(r.value)} <Sym>{localize(symbol(to, p.lang))}</Sym></> : `= ${t("undefined")}`);
      })}
    </div>
  );

  const tabs: [Tab, string][] = [["from", "fromUnit"], ["to", "toUnit"], ["number", "unitNumber"]];

  return (
    <div className="veil book-veil held-book unit-book" role="dialog" aria-modal="true" aria-label={bookName(p.lang, "units")}>
      <div className="book">
        <i className="ribbon" />
        <Hands />
        <div className="book-top">
          <h2>{bookName(p.lang, "units")}</h2>
          <Btn onClick={p.onTurnTo}>{t("turnTo")}</Btn>
          <Btn silent on={!!toc} onClick={() => show(toc ? null : { tab: "from", cat: null, unit: null })}>{t("contents")}</Btn>
          <Btn silent onClick={p.onDrop}>{t("dropBook")}</Btn>
          <Btn mini autoFocus aria-label={t("closeBook")} onClick={p.onClose}><Icon name="close" /></Btn>
        </div>
        <div
          className="pages"
          ref={pages}
          onWheel={(e) => {
            if (!toc) moveRow(Math.sign(e.deltaY) * 2);
            else if (toc.tab === "number" && depth === 0) setTocStart((s) => { const next = s + BigInt(Math.sign(e.deltaY) * 2); return next < 0n ? 0n : next; });
          }}
          onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY, moved: false })}
          onPointerUp={(e) => {
            const s = swipe.current;
            if (!s || toc) return;
            const dx = e.clientX - s.x;
            const dy = e.clientY - s.y;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { s.moved = true; moveEntry(dx < 0 ? 1 : -1); }
            else if (Math.abs(dy) > 24) { s.moved = true; sfx.paper(); moveRow(Math.round(-dy / 24)); }
          }}
          onClickCapture={(e) => { if (swipe.current?.moved) e.stopPropagation(); }}
        >
          <div className="eq eq-probe" aria-hidden><span>0</span></div>
          {toc ? (
            <div className="toc scroll" ref={contents}>
              <div className="row center">
                {tabs.map(([tab, label]) => (
                  <Btn silent key={tab} on={toc.tab === tab} onClick={() => { sfx.tab(); setPath([]); setToc({ tab, cat: tab === "number" ? null : st.cat, unit: null }); }}>
                    {t(label)}
                  </Btn>
                ))}
              </div>
              {toc.tab === "number" ? numberList() : unitList()}
            </div>
          ) : (
            <>
              {standard ? standardLeaf(from) : leaf(list[at])}
              <i className="spine" aria-hidden />
              {standard ? standardLeaf(list[(fromAt + 1) % list.length]) : leaf(list[(at + 1) % list.length])}
            </>
          )}
        </div>
        <div className="book-nav">
          {!toc && nav(<><Icon name="left" />{t("entry")}</>, () => moveEntry(-1), t("prevEntry"))}
          {!toc && nav(<Icon name="up" />, (m) => moveRow(-m), t("up"))}
          {!toc && nav(<Icon name="down" />, (m) => moveRow(m), t("down"))}
          {!toc && nav(<>{t("entry")}<Icon name="right" /></>, () => moveEntry(1), t("nextEntry"))}
        </div>
      </div>
      <Fit className="book-side" room={sideRoom}>{p.children}</Fit>
    </div>
  );
}
