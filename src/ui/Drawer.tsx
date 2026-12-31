import { useEffect, useRef, useState } from "react";
import { translate, type Lang } from "../game/i18n";
import { sfx } from "../game/audio";
import { Art, Btn, Window } from "./kit";
import { enlarge, rgb, toCanvas, toPath } from "../pixel/epx";
import { TOOL_ART } from "./scenes/tools";

export const DRAW_W = 48;
export const DRAW_H = 48;
export const blankSheet = () => new Array<boolean>(DRAW_W * DRAW_H).fill(false);

/** Sheets are shown this many times the size, in font-sized pixels. */
const SCALE = 4;
const sheetGrid = (pixels: boolean[]) => ({ w: DRAW_W, h: DRAW_H, d: Uint32Array.from(pixels, (v) => (v ? 1 : 0)) });

/** The sheet as a picture a character can look at: dark lines on white. */
export function pngOf(pixels: boolean[], scale = 8) {
  const c = document.createElement("canvas");
  c.width = DRAW_W * scale;
  c.height = DRAW_H * scale;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#000";
  pixels.forEach((v, i) => v && g.fillRect((i % DRAW_W) * scale, Math.floor(i / DRAW_W) * scale, scale, scale));
  return c.toDataURL("image/png");
}

export function Bitmap({ pixels, className }: { pixels: boolean[]; className?: string }) {
  const d = toPath(enlarge(sheetGrid(pixels), SCALE));
  return (
    <svg className={className} viewBox={`0 0 ${DRAW_W * SCALE} ${DRAW_H * SCALE}`} shapeRendering="crispEdges">
      <path d={d} fill="currentColor" />
    </svg>
  );
}

type Tool = "pencil" | "brush" | "line" | "box" | "fill" | "eraser";
type Props = { lang: Lang; pixels: boolean[]; onChange: (p: boolean[]) => void; onTake: () => void; onClose: () => void };

/** The desk as seen from a step away. */
export function DrawerView({ lang, pixels, onClose }: { lang: Lang; pixels: boolean[]; onClose: () => void }) {
  return (
    <Window title={translate(lang, "drawer")} onClose={onClose} wide station>
      <div className="scroll grow">
        <div className="station">
          <div className="easel">
            <Bitmap pixels={pixels} className="draw-canvas pixelated" />
          </div>
          <div className="easel-legs" />
        </div>
      </div>
    </Window>
  );
}

export default function Drawer(p: Props) {
  const t = (k: string) => translate(p.lang, k);
  const [tool, setTool] = useState<Tool>("pencil");
  const canvas = useRef<HTMLCanvasElement>(null);
  const px = useRef(p.pixels.slice());
  const history = useRef<boolean[][]>([]);
  const stroke = useRef<{ x: number; y: number; sx: number; sy: number; base: boolean[] } | null>(null);
  const [, setVersion] = useState(0);
  const lastSound = useRef(0);
  const held = useRef<HTMLSpanElement>(null);
  const follow = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = held.current;
    if (!el) return;
    el.style.display = "block";
    const box = e.currentTarget;
    const r = box.getBoundingClientRect();
    // tools are held by their lower-left working end
    el.style.left = `${e.clientX - r.left - box.clientLeft}px`;
    el.style.top = `${e.clientY - r.top - box.clientTop - el.offsetHeight}px`;
  };

  const paint = () => {
    const g = canvas.current!.getContext("2d")!;
    const grid = sheetGrid(px.current);
    grid.d = grid.d.map((v) => rgb(v ? 0x24160a : 0xead9ac));
    g.drawImage(toCanvas(enlarge(grid, SCALE)), 0, 0);
  };
  useEffect(paint, []);

  const commit = () => {
    paint();
    p.onChange(px.current.slice());
    setVersion((v) => v + 1);
  };

  const dot = (x: number, y: number, value: boolean, size: number) => {
    for (let dx = 0; dx < size; dx++)
      for (let dy = 0; dy < size; dy++) {
        const a = x + dx - (size >> 1);
        const b = y + dy - (size >> 1);
        if (a >= 0 && b >= 0 && a < DRAW_W && b < DRAW_H) px.current[b * DRAW_W + a] = value;
      }
  };
  const line = (x0: number, y0: number, x1: number, y1: number, value: boolean, size: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) dot(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), value, size);
  };
  const flood = (x: number, y: number) => {
    const from = px.current[y * DRAW_W + x];
    const todo = [[x, y]];
    while (todo.length) {
      const [a, b] = todo.pop()!;
      if (a < 0 || b < 0 || a >= DRAW_W || b >= DRAW_H || px.current[b * DRAW_W + a] !== from) continue;
      px.current[b * DRAW_W + a] = !from;
      todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
  };

  const at = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const clamp = (v: number, m: number) => Math.max(0, Math.min(m - 1, Math.floor(v)));
    return { x: clamp(((e.clientX - r.left) / r.width) * DRAW_W, DRAW_W), y: clamp(((e.clientY - r.top) / r.height) * DRAW_H, DRAW_H) };
  };

  const apply = (x: number, y: number) => {
    const s = stroke.current!;
    if (tool === "pencil" || tool === "brush" || tool === "eraser") {
      line(s.x, s.y, x, y, tool !== "eraser", tool === "pencil" ? 1 : tool === "brush" ? 3 : 5);
    } else {
      px.current = s.base.slice();
      if (tool === "line") line(s.sx, s.sy, x, y, true, 1);
      if (tool === "box") {
        line(s.sx, s.sy, x, s.sy, true, 1);
        line(x, s.sy, x, y, true, 1);
        line(x, y, s.sx, y, true, 1);
        line(s.sx, y, s.sx, s.sy, true, 1);
      }
    }
    s.x = x;
    s.y = y;
    if (performance.now() - lastSound.current > 55) {
      lastSound.current = performance.now();
      if (tool === "eraser") sfx.erase();
      else sfx.pencil();
    }
    paint();
  };

  return (
    <Window title={t("drawer")} onClose={p.onClose} wide station>
      <div className="scroll grow">
        <div className="station">
          <div className="row center">
            {(["pencil", "brush", "line", "box", "fill", "eraser"] as Tool[]).map((k) => (
              <Btn key={k} className="tool" on={tool === k} onClick={() => setTool(k)}><Art rows={TOOL_ART[k]} />{t(k)}</Btn>
            ))}
          </div>
          <div
            className="easel drawing-now"
            onPointerMove={(e) => follow(e)}
            onPointerDown={(e) => follow(e)}
            onPointerLeave={() => held.current && (held.current.style.display = "none")}
            onPointerUp={(e) => e.pointerType === "touch" && held.current && (held.current.style.display = "none")}
          >
            {/* the tool in your hand follows the pointer, its tip on the spot */}
            <span className="held-tool" ref={held}><Art rows={TOOL_ART[tool]} /></span>
            <canvas
              ref={canvas}
              width={DRAW_W * SCALE}
              height={DRAW_H * SCALE}
              className="pixelated draw-canvas"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const { x, y } = at(e);
                history.current = [...history.current.slice(-30), px.current.slice()];
                if (tool === "fill") {
                  flood(x, y);
                  sfx.fill();
                  commit();
                  return;
                }
                stroke.current = { x, y, sx: x, sy: y, base: px.current.slice() };
                apply(x, y);
              }}
              onPointerMove={(e) => {
                if (!stroke.current) return;
                const { x, y } = at(e);
                if (x !== stroke.current.x || y !== stroke.current.y) apply(x, y);
              }}
              onPointerUp={() => { if (stroke.current) { stroke.current = null; commit(); } }}
              onPointerCancel={() => { if (stroke.current) { stroke.current = null; commit(); } }}
            />
          </div>
          <div className="easel-legs" />
          <div className="row center">
            <Btn silent disabled={!history.current.length} onClick={() => { const prev = history.current.pop(); if (prev) { px.current = prev; sfx.down(); commit(); } }}>{t("undo")}</Btn>
            <Btn silent onClick={() => { history.current.push(px.current.slice()); px.current = blankSheet(); sfx.tear(); commit(); }}>{t("wipe")}</Btn>
            <Btn silent disabled={!px.current.some(Boolean)} onClick={p.onTake}>{t("takePaper")}</Btn>
          </div>
        </div>
      </div>
    </Window>
  );
}
