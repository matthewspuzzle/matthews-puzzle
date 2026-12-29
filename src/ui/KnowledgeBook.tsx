import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPointerEvent } from "react";
import { sfx } from "../game/audio";
import { BOOK_NAMES, translate, type Key, type Lang } from "../game/i18n";
import { ONE, PLACES, SIGN, calc, format, type Op } from "../game/math";
import { Btn, Icon, cx, type IconName } from "./pixel";

/** A place on an endless line: whole index plus how far into the next one. */
export interface Pos { i: bigint; f: number }
export interface BookState { stepA: bigint; stepB: bigint; row: Pos; entry: Pos }
export const newBook = (): BookState => ({ stepA: ONE, stepB: ONE, row: { i: 0n, f: 0 }, entry: { i: 1n, f: 0 } });

type Axis = "row" | "entry";

function shift(p: Pos, by: number, floor?: bigint): Pos {
  const total = p.f + by;
  const whole = Math.floor(total);
  const i = p.i + BigInt(whole);
  if (floor !== undefined && i < floor) return { i: floor, f: 0 };
  return { i, f: total - whole };
}
const nearest = (p: Pos) => (p.f >= 0.5 ? p.i + 1n : p.i);

const ENTRY_PX = 56; // sideways drag for one entry

interface Props {
  op: Op;
  lang: Lang;
  state: BookState;
  picked: string | null;
  onPick: (id: string, text: string) => void;
  onClose: () => void;
  onDrop: () => void;
  children: ReactNode;
}

export function KnowledgeBook({ op, lang, state, picked, onPick, onClose, onDrop, children }: Props) {
  const t = (k: Key, ...a: (string | number)[]) => translate(lang, k, ...a);
  const [, setVersion] = useState(0);
  const draw = () => setVersion((v) => v + 1);

  // table of contents: which number's step we are choosing, and the open sections
  const [toc, setToc] = useState<null | "stepA" | "stepB">(null);
  const [path, setPath] = useState<bigint[]>([]);
  const wholes = useRef<Pos>({ i: 0n, f: 0 });

  const pages = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ rowH: 40, per: 8, spread: false });
  useEffect(() => {
    const el = pages.current!;
    const measure = () => {
      const rowH = probe.current!.offsetHeight || 40;
      const heading = rowH; // the running head takes one row
      setLayout({ rowH, per: Math.max(1, Math.floor((el.clientHeight - heading) / rowH)), spread: el.clientWidth >= 620 });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(probe.current!);
    return () => ro.disconnect();
  }, []);

  // ---------- movement: drag, fling, riffle ----------
  const motion = useRef({ row: 0, entry: 0, raf: 0, last: 0, hold: null as null | { axis: Axis; dir: number; since: number } });

  const nudge = (axis: Axis, by: number) => {
    if (toc) {
      if (axis === "row" && !path.length) wholes.current = shift(wholes.current, by, 0n);
    } else if (axis === "row") state.row = shift(state.row, by, 0n);
    else {
      const before = nearest(state.entry);
      state.entry = shift(state.entry, by);
      if (nearest(state.entry) !== before) sfx.slide(0.5);
    }
    draw();
  };
  const snap = () => {
    state.row = { i: nearest(state.row), f: 0 };
    state.entry = { i: nearest(state.entry), f: 0 };
    wholes.current = { i: nearest(wholes.current), f: 0 };
    draw();
  };
  const nudgeRef = useRef(nudge);
  nudgeRef.current = nudge;
  const snapRef = useRef(snap);
  snapRef.current = snap;

  const halt = () => {
    const m = motion.current;
    cancelAnimationFrame(m.raf);
    m.raf = 0;
    m.row = 0;
    m.entry = 0;
    m.hold = null;
  };
  // the loop only runs while pages are actually moving
  const animate = () => {
    const m = motion.current;
    if (m.raf) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - m.last) / 1000));
      m.last = now;
      if (m.hold) {
        const held = (now - m.hold.since) / 1000 - 0.35;
        if (held > 0) nudgeRef.current(m.hold.axis, m.hold.dir * Math.min(1e12, 4 * 2 ** (held / 0.7)) * dt);
      }
      for (const axis of ["row", "entry"] as const) {
        if (!m[axis]) continue;
        nudgeRef.current(axis, m[axis] * dt);
        m[axis] *= Math.exp(-2.6 * dt);
        if (Math.abs(m[axis]) < 1.5) m[axis] = 0;
      }
      if (m.hold || m.row || m.entry) m.raf = requestAnimationFrame(tick);
      else {
        m.raf = 0;
        snapRef.current();
      }
    };
    m.raf = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(motion.current.raf), []);

  const drag = useRef<null | { id: number; x: number; y: number; axis: Axis | null; boost: Record<Axis, number>; trail: { at: number; p: number }[] }>(null);
  const swallow = useRef(false);

  const down = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    const m = motion.current;
    const boost = { row: m.row, entry: m.entry };
    swallow.current = !!(m.row || m.entry); // a tap that stops moving pages picks nothing
    halt();
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: null, boost, trail: [] };
  };
  const moving = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.axis) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.hypot(dx, dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) && !toc ? "entry" : "row";
      e.currentTarget.setPointerCapture(e.pointerId);
      swallow.current = true;
    }
    const by = d.axis === "row" ? (d.y - e.clientY) / layout.rowH : (d.x - e.clientX) / ENTRY_PX;
    d.x = e.clientX;
    d.y = e.clientY;
    nudge(d.axis, by);
    const now = performance.now();
    const total = (d.trail.at(-1)?.p ?? 0) + by;
    d.trail = [...d.trail.filter((s) => now - s.at < 120), { at: now, p: total }];
  };
  const up = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.axis) return snap();
    const first = d.trail[0], last = d.trail.at(-1);
    let v = 0;
    if (first && last && last.at > first.at && performance.now() - last.at < 80) v = ((last.p - first.p) / (last.at - first.at)) * 1000;
    // flinging again while the pages still fly adds up, so far places stay reachable
    if (v && Math.sign(v) === Math.sign(d.boost[d.axis])) v += d.boost[d.axis] * 1.8;
    if (Math.abs(v) < 4) return snap();
    motion.current[d.axis] = v;
    animate();
  };

  // mouse wheel, and keys
  const entryWheel = useRef(0);
  useEffect(() => {
    const el = pages.current!;
    const wheel = (e: WheelEvent) => {
      const sideways = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (path.length && toc) return; // short section lists scroll natively
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : 1;
      if (sideways && !toc) {
        entryWheel.current += ((e.deltaX || e.deltaY) * unit) / ENTRY_PX;
        const n = Math.trunc(entryWheel.current);
        if (n) {
          entryWheel.current -= n;
          nudgeRef.current("entry", n);
        }
      } else {
        nudgeRef.current("row", (e.deltaY * unit) / layout.rowH);
      }
    };
    const key = (e: KeyboardEvent) => {
      const step: Record<string, [Axis, number]> = {
        ArrowLeft: ["entry", -1], ArrowRight: ["entry", 1], ArrowUp: ["row", -1], ArrowDown: ["row", 1],
        PageUp: ["row", -10], PageDown: ["row", 10],
      };
      const s = step[e.key];
      if (!s) return;
      e.preventDefault();
      nudgeRef.current(...s);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, [layout.rowH, toc, path.length]);

  const corner = (axis: Axis, dir: number, icon: IconName, label: string) => (
    <Btn
      silent
      aria-label={label}
      onPointerDown={(e) => {
        halt();
        e.currentTarget.setPointerCapture(e.pointerId);
        sfx.paper();
        nudge(axis, dir);
        motion.current.hold = { axis, dir, since: performance.now() };
        animate();
      }}
      onPointerUp={halt}
      onPointerCancel={halt}
      onLostPointerCapture={halt}
      onClick={(e) => { if (e.detail === 0) nudge(axis, dir); }}
    >
      <Icon name={icon} />
    </Btn>
  );

  // ---------- contents ----------
  const openToc = (which: "stepA" | "stepB") => {
    halt();
    snap();
    sfx.paper();
    setPath([]);
    const w = state[which] / ONE; // show the section just above too, so 0 is in sight at first
    wholes.current = { i: w > 0n ? w - 1n : 0n, f: 0 };
    setToc(which);
  };
  const useStep = (value: bigint) => {
    if (!toc || value <= 0n) return sfx.deny();
    // stay near the same number under the new step
    if (toc === "stepA") state.row = { i: (state.row.i * state.stepA) / value, f: 0 };
    else state.entry = { i: (state.entry.i * state.stepB) / value, f: 0 };
    state[toc] = value;
    sfx.snap();
    setToc(null);
  };

  const level = path.length;
  const section = (value: bigint, canOpen: boolean) => (
    <div className="toc-row" key={String(value)}>
      <button type="button" className="toc-step" disabled={value === 0n} aria-label={`${t("useStep")} ${format(value, true)}`} onClick={() => useStep(value)}>
        <span>{format(value, true)}</span>
        <i />
      </button>
      {canOpen && (
        <Btn silent aria-label={`${t("openSection")} ${format(value, true)}`} onClick={() => { sfx.tab(); setPath([...path, value]); }}>
          <Icon name="right" scale={1} />
        </Btn>
      )}
    </div>
  );

  // ---------- pages ----------
  const bIndex = nearest(state.entry);
  const b = bIndex * state.stepB;
  const bText = format(b, state.stepB % ONE !== 0n);

  const line = (k: number) => {
    const a = (state.row.i + BigInt(k)) * state.stepA;
    const r = calc(op, a, b);
    const left = `${format(a)} ${SIGN[op]} ${b < 0n ? `(${format(b)})` : format(b)}`;
    const result = r ? format(r.value) : null;
    const id = `${op}:${a}:${b}`;
    const right = result === null ? `= ${t("undefined")}` : `${r!.exact ? "=" : "≈"} ${result}`;
    return (
      <button
        key={k}
        type="button"
        className={cx("eq", picked === id && "picked", left.length + right.length > 34 && "long")}
        style={{ height: layout.rowH }}
        disabled={result === null}
        aria-pressed={picked === id}
        onClick={() => { if (result !== null) onPick(id, result); }}
      >
        <span>{left}</span>
        <span>{right}</span>
      </button>
    );
  };

  const page = (n: number) => (
    <div className="leaf" key={n}>
      <h3 style={{ height: layout.rowH }}>
        {SIGN[op]} {bText}
      </h3>
      <div className="leaf-body" style={{ height: layout.per * layout.rowH }}>
        <div style={{ transform: `translateY(${-Math.round(state.row.f * layout.rowH)}px)` }}>
          {Array.from({ length: layout.per + (state.row.f ? 1 : 0) }, (_, k) => line(n * layout.per + k))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="veil book-veil" role="dialog" aria-modal="true" aria-label={BOOK_NAMES[lang][op]}>
      <div className="book">
        <div className="book-top">
          <h2>{BOOK_NAMES[lang][op]}</h2>
          <Btn silent on={!!toc} onClick={() => (toc ? (sfx.paper(), setToc(null)) : openToc("stepB"))}>{t("contents")}</Btn>
          <Btn silent onClick={onDrop}>{t("dropBook")}</Btn>
          <Btn autoFocus aria-label={t("closeBook")} onClick={onClose}><Icon name="close" /></Btn>
        </div>

        <div className="pages" ref={pages} onPointerDown={down} onPointerMove={moving} onPointerUp={up} onPointerCancel={up}
          onClickCapture={(e) => {
            if (swallow.current) {
              swallow.current = false;
              e.stopPropagation();
            }
          }}>
          <div className="eq probe" ref={probe} aria-hidden><span>0</span></div>
          {toc ? (
            <div className="leaf toc">
              <div className="toc-tabs" role="tablist">
                {(["stepA", "stepB"] as const).map((w) => (
                  <Btn key={w} silent role="tab" on={toc === w} onClick={() => openToc(w)}>
                    {t(w === "stepA" ? "firstNumber" : "secondNumber")}
                  </Btn>
                ))}
              </div>
              <p className="toc-now">{t("stepNow")} {format(state[toc], true)}</p>
              <div className="toc-head">
                {level > 0 && <Btn silent onClick={() => { sfx.paper(); setPath(path.slice(0, -1)); }}>{t("back")}</Btn>}
                <span>
                  {level === 0 ? t("whole") : `${format(path[level - 1], true).slice(0, level === 1 ? -PLACES : -PLACES + level - 1)}${"x".repeat(PLACES - level + 1)}`}
                </span>
              </div>
              <div className={cx("toc-list", level === 0 && "endless")}>
                {level === 0 ? (
                  <div style={{ transform: `translateY(${-Math.round(wholes.current.f * layout.rowH)}px)` }}>
                    {Array.from({ length: layout.per + 1 }, (_, k) => section((wholes.current.i + BigInt(k)) * ONE, true))}
                  </div>
                ) : (
                  Array.from({ length: 10 }, (_, d) => section(path[level - 1] + BigInt(d) * 10n ** BigInt(PLACES - level), level < PLACES))
                )}
              </div>
            </div>
          ) : (
            <div className="spread" key={String(bIndex)}>
              {page(0)}
              {layout.spread && page(1)}
            </div>
          )}
        </div>

        <div className="book-nav">
          {!toc && corner("entry", -1, "left", `${t("entry")} -`)}
          {corner("row", -1, "up", "▲")}
          {corner("row", 1, "down", "▼")}
          {!toc && corner("entry", 1, "right", `${t("entry")} +`)}
        </div>
        <p className="book-hint">{t(toc ? "contentsHint" : "bookHint")}</p>
      </div>
      <div className="book-side">{children}</div>
    </div>
  );
}
