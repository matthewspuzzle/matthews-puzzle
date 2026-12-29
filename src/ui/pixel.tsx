import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes, type PointerEvent as RPointerEvent } from "react";
import { sfx } from "../game/audio";
import type { Category } from "../game/modules";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------- icons drawn pixel by pixel ----------
const ICONS = {
  up: ["...XX...", "..XXXX..", ".XXXXXX.", "XXXXXXXX", "..XXXX..", "..XXXX..", "..XXXX..", "........"],
  down: ["........", "..XXXX..", "..XXXX..", "..XXXX..", "XXXXXXXX", ".XXXXXX.", "..XXXX..", "...XX..."],
  left: ["...X....", "..XX....", ".XXXXXXX", "XXXXXXXX", "XXXXXXXX", ".XXXXXXX", "..XX....", "...X...."],
  right: ["....X...", "....XX..", "XXXXXXX.", "XXXXXXXX", "XXXXXXXX", "XXXXXXX.", "....XX..", "....X..."],
  close: ["XX....XX", "XXX..XXX", ".XXXXXX.", "..XXXX..", "..XXXX..", ".XXXXXX.", "XXX..XXX", "XX....XX"],
  book: ["XXX..XXX", "X..XX..X", "X..XX..X", "X..XX..X", "X..XX..X", "X..XX..X", "XXXXXXXX", "...XX..."],
  gear: ["...XX...", ".XXXXXX.", ".XX..XX.", "XX....XX", "XX....XX", ".XX..XX.", ".XXXXXX.", "...XX..."],
  again: ["..XXXX.X", ".XX..XXX", "XX..XXXX", "XX......", "XX......", "XX....XX", ".XX..XX.", "..XXXX.."],
};
export type IconName = keyof typeof ICONS;

export function Art({ rows, scale = 2 }: { rows: string[]; scale?: number }) {
  const w = rows[0].length;
  return (
    <svg width={w * scale} height={rows.length * scale} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === "X" ? <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null)))}
    </svg>
  );
}
export const Icon = ({ name, scale }: { name: IconName; scale?: number }) => <Art rows={ICONS[name]} scale={scale} />;

// ---------- button ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { silent?: boolean; on?: boolean };
export function Btn({ silent, on, className, onClick, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      aria-pressed={on}
      className={cx("px-btn", on && "is-on", className)}
      onClick={(e) => {
        if (!silent) sfx.click();
        onClick?.(e);
      }}
    >
      <span className="px-face">{children}</span>
    </button>
  );
}

// ---------- Scratch-shaped pixel block ----------
function Pattern({ cat, x, y }: { cat: Category; x: number; y: number }) {
  const cells: ReactNode[] = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 10; j++) {
      const fill = {
        Body: true,
        Senses: j % 2 === 0,
        Memory: (i + j) % 2 === 0,
        Math: i % 2 === 0,
        Speech: (i + j) % 4 < 2,
        Physical: j % 3 !== 2 && (i + (Math.floor(j / 3) % 2) * 2) % 4 !== 3,
      }[cat];
      if (fill) cells.push(<rect key={`${i}-${j}`} x={x + i * 2} y={y + j * 2} width={2} height={2} />);
    }
  return <g fill="currentColor">{cells}</g>;
}

export function Swatch({ cat }: { cat: Category }) {
  return (
    <svg width={8} height={20} shapeRendering="crispEdges" aria-hidden>
      <Pattern cat={cat} x={0} y={0} />
    </svg>
  );
}

const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export function Block({ label, cat, sockets, active }: { label: string; cat: Category; sockets?: string[]; active?: boolean }) {
  const parts = (sockets ?? []).map((s) => short(s, 10));
  const widths = parts.map((s) => Math.max(2, s.length) * 8 + 8);
  const textX = 22;
  const W = Math.max(104, textX + label.length * 8 + widths.reduce((a, b) => a + b + 4, 0) + 16);
  const H = 36;
  const d = `M1 5H3V3H5V1H14V3H16V5H18V7H34V5H36V3H38V1H${W - 5}V3H${W - 3}V5H${W - 1}V${H - 5}H${W - 3}V${H - 3}H${W - 5}V${H - 1}H38V${H + 1}H36V${H + 3}H34V${H + 5}H18V${H + 3}H16V${H + 1}H14V${H - 1}H5V${H - 3}H3V${H - 5}H1Z`;
  let x = textX + label.length * 8 + 6;
  return (
    <svg className={cx("px-block", active && "is-active")} width={W} height={H + 6} shapeRendering="crispEdges">
      <path d={d} className="bk-body" strokeWidth={2} />
      <g className="bk-ink">
        <Pattern cat={cat} x={6} y={10} />
      </g>
      <text x={textX} y={26} className="bk-text">{label}</text>
      {parts.map((s, i) => {
        const at = x;
        x += widths[i] + 4;
        return (
          <g key={i}>
            <rect x={at} y={10} width={widths[i]} height={20} className="bk-socket" />
            <text x={at + widths[i] / 2 - (s.length * 8) / 2} y={26} className="bk-socket-text">{s}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------- pixel scroll area (replaces the native scrollbar) ----------
export function Scroll({ children, className, stick }: { children: ReactNode; className?: string; stick?: number }) {
  const view = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [m, setM] = useState({ top: 0, h: 1, total: 1 });
  const measure = () => {
    const v = view.current;
    if (v) setM({ top: v.scrollTop, h: v.clientHeight, total: v.scrollHeight });
  };
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    ro.observe(view.current!);
    ro.observe(inner.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (stick !== undefined && view.current) view.current.scrollTop = view.current.scrollHeight;
  }, [stick]);
  const need = m.total > m.h + 2;
  const thumb = Math.max(12, (m.h / m.total) * 100);
  const pos = need ? (m.top / (m.total - m.h)) * (100 - thumb) : 0;
  const by = (d: number) => view.current!.scrollBy({ top: d });
  const drag = (e: RPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = ((e.clientY - r.top) / r.height) * 100 - thumb / 2;
    view.current!.scrollTop = (p / (100 - thumb)) * (m.total - m.h);
  };
  return (
    <div className={cx("px-scroll", className)}>
      <div className="px-view" ref={view} onScroll={measure}>
        <div className="px-inner" ref={inner}>{children}</div>
      </div>
      {need && (
        <div className="px-bar" aria-hidden>
          <button type="button" tabIndex={-1} onClick={() => { sfx.click(); by(-80); }}><Icon name="up" scale={1} /></button>
          <div
            className="px-track"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); sfx.click(); drag(e); }}
            onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e); }}
          >
            <div className="px-thumb" style={{ height: `${thumb}%`, top: `${Math.round(pos * 10) / 10}%` }} />
          </div>
          <button type="button" tabIndex={-1} onClick={() => { sfx.click(); by(80); }}><Icon name="down" scale={1} /></button>
        </div>
      )}
    </div>
  );
}

// ---------- slider, stepper, toggle ----------
export function Slider({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const set = (v: number) => {
    const n = Math.max(0, Math.min(10, v));
    if (n !== value) {
      sfx.slide(n / 10);
      onChange(n);
    }
  };
  const at = (e: RPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    set(Math.round(((e.clientX - r.left) / r.width) * 10));
  };
  return (
    <div
      className="px-slider"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={value}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at(e); }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e); }}
      onKeyDown={(e) => {
        const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
        if (d) {
          e.preventDefault();
          e.stopPropagation();
          set(value + d);
        }
      }}
    >
      {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < value ? "full" : ""} />)}
    </div>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="px-stepper">
      <Btn silent aria-label={`${label} down`} disabled={value <= min} onClick={() => { sfx.down(); onChange(value - 1); }}>-</Btn>
      <output>{value}</output>
      <Btn silent aria-label={`${label} up`} disabled={value >= max} onClick={() => { sfx.up(); onChange(value + 1); }}>+</Btn>
    </div>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Btn silent role="switch" aria-checked={value} aria-label={label} onClick={() => { (value ? sfx.down : sfx.up)(); onChange(!value); }}>
      {value ? "[■] ON " : "[ ] OFF"}
    </Btn>
  );
}

export function Win({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) { sfx.down(); onClose(); } }}>
      <div className={cx("window", wide && "wide")} role="dialog" aria-modal="true" aria-label={title}>
        <div className="window-bar">
          <h2>{title}</h2>
          <Btn autoFocus aria-label="Close" onClick={onClose}><Icon name="close" /></Btn>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------- drag and drop that works with mouse and touch ----------
let dragging = false;
let justDragged = false;
window.addEventListener("touchmove", (e) => { if (dragging) e.preventDefault(); }, { passive: false });

export const wasDragged = () => justDragged;

export function startDrag(e: RPointerEvent, label: string, onDrop: (target: string) => void) {
  if (e.button !== 0) return;
  const x0 = e.clientX, y0 = e.clientY;
  const touch = e.pointerType === "touch";
  let armed = !touch;
  let ghost: HTMLDivElement | null = null;
  justDragged = false;
  const hold = touch ? window.setTimeout(() => { armed = true; dragging = true; lift(x0, y0); }, 260) : 0;
  const lift = (x: number, y: number) => {
    if (!ghost) {
      ghost = document.createElement("div");
      ghost.className = "ghost";
      ghost.textContent = label;
      document.body.append(ghost);
      dragging = true;
      sfx.grab();
    }
    ghost.style.left = `${Math.round(x - 20)}px`;
    ghost.style.top = `${Math.round(y - 36)}px`;
  };
  const move = (ev: PointerEvent) => {
    const far = Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8;
    if (!armed) {
      if (far) end(); // the finger is scrolling, not dragging
      return;
    }
    if (far || ghost) lift(ev.clientX, ev.clientY);
  };
  const up = (ev: PointerEvent) => {
    if (ghost) {
      justDragged = true;
      window.setTimeout(() => (justDragged = false), 50);
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-drop]");
      if (hit) onDrop(hit.dataset.drop!);
    }
    end();
  };
  const end = () => {
    window.clearTimeout(hold);
    ghost?.remove();
    ghost = null;
    dragging = false;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", end);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", end);
}
