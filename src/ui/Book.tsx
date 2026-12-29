import { useEffect, useRef, useState, type ReactNode } from "react";
import { bookName, translate, type Lang } from "../game/i18n";
import { ONE, SIGN, compute, format, type Op } from "../game/num";
import { sfx } from "../game/audio";
import { Btn, Icon, cx } from "./kit";

export type PageState = { stepA: bigint; stepB: bigint; row: bigint; entry: bigint };
export const newPage = (): PageState => ({ stepA: ONE, stepB: ONE, row: 0n, entry: 1n });

type Props = {
  op: Op;
  lang: Lang;
  state: PageState;
  picked: string | null;
  onPick: (id: string, value: string) => void;
  onClose: () => void;
  onDrop: () => void;
  onTurnTo: () => void;
  children: ReactNode;
};

export default function Book(p: Props) {
  const t = (k: string) => translate(p.lang, k);
  const [, setTick] = useState(0);
  const redraw = () => setTick((v) => v + 1);
  const [contents, setContents] = useState<"stepA" | "stepB" | null>(null);
  const [path, setPath] = useState<bigint[]>([]);
  const [rows, setRows] = useState(8);
  const pages = useRef<HTMLDivElement>(null);
  const hold = useRef<{ t: number; n: number }>({ t: 0, n: 0 });
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const st = p.state;

  useEffect(() => {
    const el = pages.current!;
    const measure = () => {
      const row = el.querySelector<HTMLElement>(".eq-probe")?.offsetHeight || 48;
      setRows(Math.max(3, Math.floor(el.clientHeight / row) - 1));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const moveRow = (d: number) => {
    if (contents) return;
    const next = st.row + BigInt(d);
    st.row = next < 0n ? 0n : next;
    redraw();
  };
  const moveEntry = (d: number) => {
    st.entry += BigInt(d);
    sfx.paper();
    redraw();
  };

  // hold a corner button to riffle, faster and faster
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
    if (map[e.key] && !contents) { e.preventDefault(); map[e.key](); }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const b = st.entry * st.stepB;
  const nav = (label: ReactNode, fn: (m: number) => void, aria: string) => (
    <Btn silent aria-label={aria} onPointerDown={() => repeat(fn)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      {label}
    </Btn>
  );

  const depth = path.length;
  const stepRow = (v: bigint, deeper: boolean) => (
    <div className="toc-row" key={String(v)}>
      <button type="button" className="toc-step" onClick={() => { st[contents!] = v; if (v !== 0n || contents === "stepB") { sfx.paper(); setContents(null); redraw(); } }} disabled={v === 0n}>
        <span>{format(v, false)}</span>
        <i />
      </button>
      {deeper && (
        <Btn silent mini aria-label={t("openSection")} onClick={() => { sfx.paper(); setPath([...path, v]); }}>
          <Icon name="right" />
        </Btn>
      )}
    </div>
  );
  const [tocStart, setTocStart] = useState(0n);

  return (
    <div className="veil book-veil" role="dialog" aria-modal="true" aria-label={bookName(p.lang, p.op)}>
      <div className="book">
        <div className="book-top">
          <h2>{bookName(p.lang, p.op)}</h2>
          <Btn onClick={p.onTurnTo}>{t("turnTo")}</Btn>
          <Btn silent on={!!contents} onClick={() => { sfx.paper(); setPath([]); setContents(contents ? null : "stepB"); }}>{t("contents")}</Btn>
          <Btn silent onClick={p.onDrop}>{t("dropBook")}</Btn>
          <Btn mini autoFocus aria-label={t("closeBook")} onClick={p.onClose}><Icon name="close" /></Btn>
        </div>
        <div
          className="pages"
          ref={pages}
          onWheel={(e) => (contents && depth === 0 ? setTocStart((s) => (s + BigInt(Math.sign(e.deltaY) * 2) < 0n ? 0n : s + BigInt(Math.sign(e.deltaY) * 2))) : moveRow(Math.sign(e.deltaY) * 2))}
          onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY, moved: false })}
          onPointerUp={(e) => {
            const s = swipe.current;
            if (!s || contents) return;
            const dx = e.clientX - s.x;
            const dy = e.clientY - s.y;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { s.moved = true; moveEntry(dx < 0 ? 1 : -1); }
            else if (Math.abs(dy) > 24) { s.moved = true; sfx.paper(); moveRow(Math.round(-dy / 24)); }
          }}
          onClickCapture={(e) => { if (swipe.current?.moved) e.stopPropagation(); }}
        >
          <div className="eq eq-probe" aria-hidden><span>0</span></div>
          {contents ? (
            <div className="toc">
              <div className="row center">
                {(["stepA", "stepB"] as const).map((k) => (
                  <Btn silent key={k} on={contents === k} onClick={() => { sfx.tab(); setContents(k); setPath([]); }}>
                    {t(k === "stepA" ? "firstNumber" : "secondNumber")}
                  </Btn>
                ))}
              </div>
              <p className="center-text">{t("stepNow")} {format(st[contents])}</p>
              <div className="row">
                {depth > 0 && <Btn silent onClick={() => { sfx.paper(); setPath(path.slice(0, -1)); }}>{t("back")}</Btn>}
                <span>{depth === 0 ? t("whole") : `${format(path[depth - 1])} …`}</span>
                {depth === 0 && (
                  <span className="row">
                    <Btn mini silent onClick={() => { sfx.slide(0.3); setTocStart((s) => (s > 8n ? s - 8n : 0n)); }}><Icon name="up" /></Btn>
                    <Btn mini silent onClick={() => { sfx.slide(0.6); setTocStart((s) => s + 8n); }}><Icon name="down" /></Btn>
                  </span>
                )}
              </div>
              <div className="toc-list scroll">
                {depth === 0
                  ? Array.from({ length: 10 }, (_, i) => stepRow((tocStart + BigInt(i)) * ONE, true))
                  : Array.from({ length: 10 }, (_, i) => stepRow(path[depth - 1] + BigInt(i) * 10n ** BigInt(10 - depth), depth < 10))}
              </div>
            </div>
          ) : (
            <div className="leaf" key={String(st.entry)}>
              <h3>{SIGN[p.op]} {format(b)}</h3>
              {Array.from({ length: rows }, (_, n) => {
                const a = (st.row + BigInt(n)) * st.stepA;
                const r = compute(p.op, a, b);
                const value = r ? format(r.value) : null;
                const id = `${p.op}:${a}:${b}`;
                return (
                  <button type="button" key={n} className={cx("eq", p.picked === id && "picked")} disabled={value === null} onClick={() => { if (value !== null) p.onPick(id, value); }}>
                    <span>{format(a)} {SIGN[p.op]} {b < 0n ? `(${format(b)})` : format(b)}</span>
                    <span>{value === null ? `= ${t("undefined")}` : `${r!.exact ? "=" : "≈"} ${value}`}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="book-nav">
          {!contents && nav(<><Icon name="left" />{t("entry")}</>, (m) => moveEntry(-m), "previous entry")}
          {!contents && nav(<Icon name="up" />, (m) => moveRow(-m), "up")}
          {!contents && nav(<Icon name="down" />, (m) => moveRow(m), "down")}
          {!contents && nav(<>{t("entry")}<Icon name="right" /></>, (m) => moveEntry(m), "next entry")}
        </div>
      </div>
      <div className="book-side">{p.children}</div>
    </div>
  );
}
