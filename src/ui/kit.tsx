// The single set of UI parts every screen is built from.
import { createContext, useContext, useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import data from "../game/original.json";
import { sfx } from "../game/audio";
import Fit from "./Fit";
import { split, tokenize } from "../game/words";
import { drawCharacter, type Dir } from "../game/render";
import type { Look } from "../game/cosmetics";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Art({ rows, n = 1, className }: { rows: string[]; n?: number; className?: string }) {
  const w = rows[0].length;
  const size = (v: number) => `calc(var(--u) * ${v * n})`;
  return (
    <svg className={cx("art", className)} style={{ width: size(w), height: size(rows.length) }} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden>
      <path fill="currentColor" d={rows.map((r, y) => [...r].map((c, x) => (c === "X" || c === "O" ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("")} />
    </svg>
  );
}

const ICONS: Record<string, string[]> = {
  ...(data.ui as Record<string, string[]>),
  home: ["...XX...", "..XXXX..", ".XXXXXX.", "XXXXXXXX", ".XXXXXX.", ".XX..XX.", ".XX..XX.", "........"],
  hat: ["........", "..XXXX..", "..XXXX..", "..XXXX..", "..X..X..", "XXXXXXXX", "........", "........"],
  key: ["XXXXXXXX", "X......X", "X.X.X.XX", "XX.X.X.X", "X.XXXX.X", "X......X", "XXXXXXXX", "........"],
  abacus: ["XXXXXXXX", "XX.X.XXX", "XX.XXXXX", "XXXX.X.X", "X.XX.XXX", "X.XXXXXX", "XXXXXXXX", "X......X"],
  pen: [".....XX.", "....XXXX", "...XXXX.", "..XXXX..", ".XXXX...", "XXXX....", "XXX.....", "XX......"],
};
export const Icon = ({ name, n }: { name: string; n?: number }) => <Art rows={ICONS[name]} n={n} />;

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { silent?: boolean; on?: boolean; big?: boolean; mini?: boolean };
export function Btn({ silent, on, big, mini, className, onClick, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...rest}
      className={cx("px-btn", on && "is-on", big && "big", mini && "mini", className)}
      onClick={(e) => {
        if (!silent) sfx.click();
        onClick?.(e);
      }}
    >
      <span className="px-face">{children}</span>
    </button>
  );
}

export function Window({ title, onClose, children, wide, className }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; className?: string }) {
  return (
    <div className="veil" onPointerDown={(e) => !(e.target as Element).closest(".window") && (sfx.down(), onClose())}>
      <Fit className="fill">
      <div className={cx("window", wide && "wide", className)} role="dialog" aria-modal="true">
        <div className="window-bar">
          <h2>{title}</h2>
          <Btn mini aria-label={document.documentElement.lang === "zh-Hant" ? "關閉視窗" : "Close window"} onClick={onClose}>
            <Icon name="close" />
          </Btn>
        </div>
        <div className="window-body">{children}</div>
      </div>
      </Fit>
    </div>
  );
}

/** What each picked token currently holds, so a word-only pick can be told from a whole one. */
export const PickedText = createContext<Record<string, string>>({});
/** Two presses closer together than this count as one double press. */
const DOUBLE_MS = 350;

export type PickFn = (id: string, value: string, whole?: boolean) => void;

/** Text whose words can be picked, one or several. Numbers show the picking order. */
export function Words({ text, id, picked, onPick, prose }: { text: string; id: string; picked: string[]; onPick: PickFn; prose?: boolean }) {
  const values = useContext(PickedText);
  const last = useRef({ key: "", at: 0 });
  return (
    <div className={cx("words", prose && "prose")}>
      {tokenize(text).map((t, i) => {
        const key = `${id}:${i}`;
        const at = picked.indexOf(key);
        const part = split(t.value);
        const wordOnly = at >= 0 && values[key] !== t.value;
        return (
          <button
            type="button"
            key={key}
            className={cx("word", at >= 0 && "picked", wordOnly && "part")}
            aria-pressed={at >= 0}
            onClick={() => {
              const now = performance.now();
              const twice = last.current.key === key && now - last.current.at < DOUBLE_MS;
              last.current = twice ? { key: "", at: 0 } : { key, at: now };
              sfx.click();
              if (twice) onPick(key, t.value, true);
              else onPick(key, part.word);
            }}
          >
            {part.before}
            <span className="core">{part.word}</span>
            {part.after}
            {at >= 0 && picked.length > 1 && <b className="order">{at + 1}</b>}
          </button>
        );
      })}
    </div>
  );
}

export function Slider({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const set = (v: number) => {
    const n = Math.max(0, Math.min(10, v));
    if (n !== value) {
      sfx.slide(n / 10);
      onChange(n);
    }
  };
  const at = (e: React.PointerEvent) => {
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
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && at(e)}
      onKeyDown={(e) => {
        const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
        if (d) { e.preventDefault(); e.stopPropagation(); set(value + d); }
      }}
    >
      {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < value ? "full" : ""} />)}
    </div>
  );
}

export function CharacterView({ look, dir = "down", walking = false, n = 4 }: { look: Look; dir?: Dir; walking?: boolean; n?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      const g = ref.current?.getContext("2d");
      if (!g) return;
      g.clearRect(0, 0, 24, 30);
      const frame = walking ? [1, 0, 2, 0][Math.floor(t / 160) % 4] : 0;
      drawCharacter(g, 4, 8, dir, frame, !walking && Math.floor(t / 600) % 2 ? 1 : 0, look);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [look, dir, walking]);
  return <canvas ref={ref} width={24} height={30} className="pixelated" style={{ width: `calc(var(--u) * ${24 * n})`, height: `calc(var(--u) * ${30 * n})` }} />;
}
