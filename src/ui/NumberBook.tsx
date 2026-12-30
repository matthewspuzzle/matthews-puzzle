// The Number Bases Book and the Number Formats Book. They handle like the Units
// Book: up and down run through the number, left and right turn to another base
// or format, and every row can be picked.
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { bookName, translate, type Lang } from "../game/i18n";
import { ONE, format } from "../game/num";
import { decimalMark, localize } from "../game/locale";
import { sfx } from "../game/audio";
import {
  FORMATS, MAX_BASE, abbreviated, asEntry, decimal, percentage, power10, roman, subscript, toBase,
  type FormatId, type Numeral, type Ratio,
} from "../game/notation";
import Fit from "./Fit";
import Num from "./Num";
import Hands from "./scenes/Hands";
import { sideRoom } from "./Book";
import { onTallPage, useWholeRows } from "./rows";
import { Btn, Icon, cx, useDoublePress, type PickFn } from "./kit";
import { Sym } from "./Units";

/** The step is num ÷ den, so a marked number in any base is kept exactly. `to` is a base, or a place in FORMATS. */
export type NumberPage = { from: number; to: number; num: bigint; den: bigint; row: bigint };
export const newBasesPage = (): NumberPage => ({ from: 10, to: 2, num: 1n, den: 1n, row: 0n });
export const newFormatsPage = (): NumberPage => ({ from: 10, to: 0, num: 1n, den: 1n, row: 0n });

type Kind = "bases" | "formats";
type Props = {
  kind: Kind;
  lang: Lang;
  state: NumberPage;
  picked: string[];
  onPick: PickFn;
  onClose: () => void;
  onDrop: () => void;
  onTurnTo: () => void;
  children: ReactNode;
};
type Tab = "from" | "to" | "number";
/** What a row shows and what picking it takes; `bare` is null where there is nothing to take. */
type Entry = { source: ReactNode; result: ReactNode; bare: string | null; whole: string };

/** Digits of another base are never grouped, only given the local decimal mark. */
const inBase = (value: string, base: number) => (base === 10 ? <Num text={value} /> : value.replace(".", decimalMark()));

/** Each letter carries its own bars, so a long numeral can still wrap. */
const Roman = ({ parts }: { parts: Numeral[] }) => (
  <span className="roman">
    {parts.map((part, i) =>
      part.bars === 0 ? (
        <Fragment key={i}>{[...part.letters].map((c, j) => (part.letters === "Nulla" ? c : <span className="numeral" key={j}>{c}</span>))}</Fragment>
      ) : (
        [...part.letters].map((c, j) => <span className="numeral barred" style={{ "--bars": part.bars } as CSSProperties} key={`${i}.${j}`}>{c}</span>)
      ),
    )}
  </span>
);

export default function NumberBook(p: Props) {
  const t = (k: string, ...a: (string | number)[]) => translate(p.lang, k, ...a);
  const bases = p.kind === "bases";
  const [, setTick] = useState(0);
  const redraw = () => setTick((v) => v + 1);
  const [toc, setToc] = useState<Tab | null>(null);
  const [path, setPath] = useState<bigint[]>([]);
  const [tocStart, setTocStart] = useState(0n);
  const [rows, setRows] = useState(8);
  const pages = useRef<HTMLDivElement>(null);
  const hold = useRef<{ t: number; n: number }>({ t: 0, n: 0 });
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const pressedTwice = useDoublePress();
  const st = p.state;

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
  useWholeRows(pages);

  // each new list of the contents starts at its top
  const contents = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (contents.current) contents.current.scrollTop = 0;
  }, [toc, path.length]);

  const moveRow = (d: number) => {
    if (toc) return;
    const next = st.row + BigInt(d);
    st.row = next < 0n ? 0n : next;
    redraw();
  };
  /** The base or format `n` places past `value`, going round. */
  const along = (value: number, n: number) => {
    const count = bases ? MAX_BASE : FORMATS.length;
    const first = bases ? 1 : 0;
    return ((((value - first + n) % count) + count) % count) + first;
  };
  const moveEntry = (d: number) => {
    st.to = along(st.to, Math.sign(d) * 2);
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

  const show = (next: Tab | null) => {
    sfx.paper();
    setPath([]);
    setToc(next);
  };

  // ---------------------------------------------------------- contents
  const line = (key: number, label: string, mark: string, onClick: () => void, current: boolean) => (
    <div className="toc-row" key={key}>
      <button type="button" className={cx("toc-step", current && "current")} aria-current={current || undefined} onClick={onClick}>
        <span>{label}</span>
        <i />
        {mark && <b>{mark}</b>}
      </button>
    </div>
  );

  const choiceList = (tab: "from" | "to") => (
    <>
      {bases && <p className="center-text">{t("baseDigits")}</p>}
      <div className="unit-list">
        {bases
          ? Array.from({ length: MAX_BASE }, (_, i) => i + 1).map((b) =>
              line(b, t("baseName", b), subscript(b), () => {
                st[tab] = b;
                // a new first base leads on to the second
                show(tab === "from" ? "to" : null);
              }, st[tab] === b))
          : FORMATS.map((f, i) => line(i, t(f), "", () => { st.to = i; show(null); }, st.to === i))}
      </div>
    </>
  );

  // the same number contents as the other books
  const depth = path.length;
  const numberRow = (v: bigint, deeper: boolean) => (
    <div className="toc-row" key={String(v)}>
      <button type="button" className="toc-step" disabled={v === 0n} onClick={() => { st.num = v; st.den = ONE; show(null); }}>
        <span><Num text={format(v)} />{bases && subscript(10)}</span>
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
      <p className="center-text">{t("stepNow")} <Num text={decimal([st.num, st.den]).value} />{bases && subscript(10)}</p>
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
  const baseEntry = (x: Ratio, to: number): Entry => {
    const a = toBase(x, st.from);
    // a number the first base cannot write is named in base ten
    const source = a.value === null
      ? <><Num text={decimal(x).value} />{subscript(10)}</>
      : <>{inBase(a.value, st.from)}{subscript(st.from)}</>;
    const b = a.value === null ? a : toBase(x, to);
    if (a.value === null || b.value === null) {
      const why = a.value === null ? a.why : (b as { why: string }).why;
      return { source, result: `= ${t(why)}`, bare: null, whole: "" };
    }
    const value = asEntry(b.value, to);
    return {
      source,
      result: <>{a.exact && b.exact ? "=" : "≈"} {inBase(b.value, to)}{subscript(to)}</>,
      bare: value,
      whole: `${value} (${to})`,
    };
  };

  const formatEntry = (x: Ratio, id: FormatId): Entry => {
    const number = decimal(x).value;
    const source = <Num text={number} />;
    const entry = (exact: boolean, taken: string, shown: ReactNode): Entry => ({
      source, result: <>{exact ? "=" : "≈"} {shown}</>, bare: taken, whole: taken,
    });
    if (id === "engineering" || id === "scientific") {
      const r = power10(x, id === "scientific" ? 1 : 3);
      const [mantissa, power] = r.value.split(" × ");
      return entry(r.exact, r.value, <><Num text={mantissa} /> <span className="nowrap">× {power}</span></>);
    }
    if (id === "roman") {
      const r = roman(x);
      return entry(r.exact, r.text, <Roman parts={r.parts} />);
    }
    if (id === "abbreviated") {
      const r = abbreviated(x);
      return entry(r.exact, r.symbol ? `${r.number} ${r.symbol}` : r.number,
        <><Num text={r.number} />{r.symbol && <> <Sym>{r.symbol}</Sym></>}</>);
    }
    const r = percentage(x);
    return entry(r.exact, `${r.value} %`, <><Num text={r.value} /> <Sym>%</Sym></>);
  };

  const leaf = (to: number) => (
    <div className="leaf" key={to}>
      <h3>
        <span>{bases ? <>{t("baseName", st.from)} → {t("baseName", to)}</> : t(FORMATS[to])}</span>
        {!bases && (
          <small>
            {t("plainNumber")} →{" "}
            {to === 0 ? "a × 10³ⁿ" : to === 1 ? "a × 10ⁿ" : to === 2 ? <Roman parts={[{ letters: "X", bars: 1 }]} /> : to === 3 ? <><Sym>k</Sym> <Sym>M</Sym> <Sym>G</Sym></> : <Sym>%</Sym>}
          </small>
        )}
      </h3>
      {Array.from({ length: rows }, (_, n) => {
        const x: Ratio = [(st.row + BigInt(n)) * st.num, st.den];
        const e = bases ? baseEntry(x, to) : formatEntry(x, FORMATS[to]);
        const id = `${p.kind}:${bases ? st.from : ""}:${to}:${x[0]}/${x[1]}`;
        const order = p.picked.indexOf(id);
        return (
          <button type="button" key={n} className={cx("eq", order >= 0 && "picked")} aria-pressed={order >= 0} disabled={e.bare === null} onClick={() => {
            if (e.bare === null) return;
            if (pressedTwice(id)) p.onPick(id, e.whole, true);
            else p.onPick(id, e.bare);
          }}>
            <span>{e.source}</span>
            <span>{e.result}</span>
            {order >= 0 && p.picked.length > 1 && <b className="order">{order + 1}</b>}
          </button>
        );
      })}
    </div>
  );

  const tabs: [Tab, string][] = bases
    ? [["from", "fromBase"], ["to", "toBase"], ["number", "unitNumber"]]
    : [["to", "numberFormat"], ["number", "unitNumber"]];

  return (
    <div className="veil book-veil held-book unit-book number-book" role="dialog" aria-modal="true" aria-label={bookName(p.lang, p.kind)}>
      <div className="book">
        <i className="ribbon" />
        <Hands />
        <div className="book-top">
          <h2>{bookName(p.lang, p.kind)}</h2>
          <Btn onClick={p.onTurnTo}>{t("turnTo")}</Btn>
          <Btn silent on={!!toc} onClick={() => show(toc ? null : tabs[0][0])}>{t("contents")}</Btn>
          <Btn silent onClick={p.onDrop}>{t("dropBook")}</Btn>
          <Btn mini autoFocus aria-label={t("closeBook")} onClick={p.onClose}><Icon name="close" /></Btn>
        </div>
        <div
          className="pages"
          ref={pages}
          onWheel={(e) => {
            if (onTallPage(e.target)) return;
            if (!toc) moveRow(Math.sign(e.deltaY) * 2);
            else if (toc === "number" && depth === 0) setTocStart((s) => { const next = s + BigInt(Math.sign(e.deltaY) * 2); return next < 0n ? 0n : next; });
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
                  <Btn silent key={tab} on={toc === tab} onClick={() => { sfx.tab(); setPath([]); setToc(tab); }}>
                    {t(label)}
                  </Btn>
                ))}
              </div>
              {toc === "number" ? numberList() : choiceList(toc)}
            </div>
          ) : (
            <>
              {leaf(st.to)}
              <i className="spine" aria-hidden />
              {leaf(along(st.to, 1))}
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
