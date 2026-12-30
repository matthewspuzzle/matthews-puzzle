import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { bookName, translate, type Lang } from "../game/i18n";
import { ONE, SIGN, compute, format, type Op } from "../game/num";
import { localize } from "../game/locale";
import { sfx } from "../game/audio";
import data from "../game/original.json";
import { SPRITE_DESC, WIKI } from "../game/wiki";
import { spriteName } from "../game/i18n";
import Fit from "./Fit";
import Hands from "./scenes/Hands";
import { Art, Btn, Icon, Words, cx, type PickFn } from "./kit";

export type PageState = { stepA: bigint; stepB: bigint; row: bigint; entry: bigint };
export const newPage = (): PageState => ({ stepA: ONE, stepB: ONE, row: 0n, entry: 1n });

type Props = {
  op: Op;
  lang: Lang;
  state: PageState;
  picked: string[];
  onPick: PickFn;
  onClose: () => void;
  onDrop: () => void;
  onTurnTo: () => void;
  children: ReactNode;
};

// beside the book it has the full height; under it, what the book can spare
export const sideRoom = (box: HTMLElement) => {
  const veil = box.parentElement!;
  const beside = getComputedStyle(veil).flexDirection === "row";
  return beside ? veil.clientHeight * 0.96 : veil.clientHeight * 0.46;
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
    const ro = new ResizeObserver(() => { measure(); setTick((v) => v + 1); });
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

  const moveRow = (d: number) => {
    if (contents) return;
    const next = st.row + BigInt(d);
    st.row = next < 0n ? 0n : next;
    redraw();
  };
  const moveEntry = (d: number) => {
    st.entry += BigInt(d) * 2n;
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

  const nav = (label: ReactNode, fn: (m: number) => void, aria: string) => (
    <Btn silent aria-label={aria} onPointerDown={() => repeat(fn)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      {label}
    </Btn>
  );

  const depth = path.length;
  const stepRow = (v: bigint, deeper: boolean) => (
    <div className="toc-row" key={String(v)}>
      <button type="button" className="toc-step" onClick={() => { st[contents!] = v; if (v !== 0n || contents === "stepB") { sfx.paper(); setContents(null); redraw(); } }} disabled={v === 0n}>
        <span>{localize(format(v, false))}</span>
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

  const leaf = (entry: bigint) => {
    const b = entry * st.stepB;
    return (
      <div className="leaf" key={String(entry)}>
        <h3>{SIGN[p.op]} {localize(format(b))}</h3>
        {Array.from({ length: rows }, (_, n) => {
          const a = (st.row + BigInt(n)) * st.stepA;
          const r = compute(p.op, a, b);
          const value = r ? format(r.value) : null;
          const id = `${p.op}:${a}:${b}`;
          const at = p.picked.indexOf(id);
          return (
            <button type="button" key={n} className={cx("eq", at >= 0 && "picked")} aria-pressed={at >= 0} disabled={value === null} onClick={() => { if (value !== null) p.onPick(id, value); }}>
              <span>{localize(format(a))} {SIGN[p.op]} {b < 0n ? `(${localize(format(b))})` : localize(format(b))}</span>
              <span>{value === null ? `= ${t("undefined")}` : `${r!.exact ? "=" : "≈"} ${localize(value)}`}</span>
              {at >= 0 && p.picked.length > 1 && <b className="order">{at + 1}</b>}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="veil book-veil held-book" role="dialog" aria-modal="true" aria-label={bookName(p.lang, p.op)}>
      <div className="book">
        <i className="ribbon" />
        <Hands />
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
              <p className="center-text">{t("stepNow")} {localize(format(st[contents]))}</p>
              <div className="row">
                {depth > 0 && <Btn silent onClick={() => { sfx.paper(); setPath(path.slice(0, -1)); }}>{t("back")}</Btn>}
                <span>{depth === 0 ? t("whole") : `${localize(format(path[depth - 1]))} …`}</span>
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
            <>
              {leaf(st.entry)}
              <i className="spine" aria-hidden />
              {leaf(st.entry + 1n)}
            </>
          )}
        </div>
        <div className="book-nav">
          {!contents && nav(<><Icon name="left" />{t("entry")}</>, (m) => moveEntry(-m), t("prevEntry"))}
          {!contents && nav(<Icon name="up" />, (m) => moveRow(-m), t("up"))}
          {!contents && nav(<Icon name="down" />, (m) => moveRow(m), t("down"))}
          {!contents && nav(<>{t("entry")}<Icon name="right" /></>, (m) => moveEntry(m), t("nextEntry"))}
        </div>
      </div>
      <Fit className="book-side" room={sideRoom}>{p.children}</Fit>
    </div>
  );
}

const icons = data.icons as Record<string, string[]>;

type WikiProps = {
  lang: Lang;
  state: { spread: number };
  picked: string[];
  onPick: PickFn;
  onClose: () => void;
  onDrop: () => void;
  children: ReactNode;
};

export function WikiBook(p: WikiProps) {
  const t = (k: string) => translate(p.lang, k);
  const [, setTick] = useState(0);
  const list = WIKI[p.lang];
  const spreads = Math.ceil(list.length / 2);
  const at = Math.min(p.state.spread, spreads - 1);
  const [contents, setContents] = useState(false);
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const go = (n: number) => {
    p.state.spread = Math.max(0, Math.min(spreads - 1, n));
    sfx.paper();
    setContents(false);
    setTick((v) => v + 1);
  };
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (e.key === "ArrowLeft") go(at - 1);
    if (e.key === "ArrowRight") go(at + 1);
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const leaf = (i: number) => {
    const page = list[i];
    return (
      <div className="leaf scroll" key={i}>
        {page && <h3>{page.title}</h3>}
        {page?.body?.map((line, n) => <Words prose key={line} text={line} id={`wiki${i}.${n}`} picked={p.picked} onPick={p.onPick} />)}
        {page?.sprites?.map((name) => (
          <article key={name} className="entry">
            <h4><Art rows={icons[name]} /><span>{spriteName(p.lang, name)}</span></h4>
            <Words prose text={SPRITE_DESC[p.lang][name]} id={`wiki-${name}`} picked={p.picked} onPick={p.onPick} />
          </article>
        ))}
      </div>
    );
  };

  return (
    <div className="veil book-veil held-book" role="dialog" aria-modal="true" aria-label={t("wiki")}>
      <div className="book">
        <i className="ribbon" />
        <Hands />
        <div className="book-top">
          <h2>{t("wiki")}</h2>
          <Btn silent on={contents} onClick={() => { sfx.paper(); setContents(!contents); }}>{t("contents")}</Btn>
          <Btn silent onClick={p.onDrop}>{t("dropBook")}</Btn>
          <Btn mini autoFocus aria-label={t("closeBook")} onClick={p.onClose}><Icon name="close" /></Btn>
        </div>
        <div
          className="pages wiki"
          onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY, moved: false })}
          onPointerUp={(e) => {
            const s = swipe.current;
            if (!s || contents) return;
            const dx = e.clientX - s.x;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) { s.moved = true; go(at + (dx < 0 ? 1 : -1)); }
          }}
          onClickCapture={(e) => { if (swipe.current?.moved) e.stopPropagation(); }}
        >
          {contents ? (
            <div className="index scroll">
              {list.map((pg, i) => <Btn silent key={pg.title} onClick={() => go(Math.floor(i / 2))}>{pg.title}</Btn>)}
            </div>
          ) : (
            <>
              {leaf(at * 2)}
              <i className="spine" aria-hidden />
              {leaf(at * 2 + 1)}
            </>
          )}
        </div>
        <div className="book-nav">
          <Btn silent disabled={at <= 0} aria-label={t("prevPage")} onClick={() => go(at - 1)}><Icon name="left" /></Btn>
          <span>{at + 1}/{spreads}</span>
          <Btn silent disabled={at >= spreads - 1} aria-label={t("nextPage")} onClick={() => go(at + 1)}><Icon name="right" /></Btn>
        </div>
      </div>
      <Fit className="book-side" room={sideRoom}>{p.children}</Fit>
    </div>
  );
}
