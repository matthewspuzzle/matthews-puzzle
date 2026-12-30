// A small drawn scene. One canvas pixel is one game (font) pixel.
import { useEffect, useRef } from "react";

export type G = CanvasRenderingContext2D;
export const px = (g: G, x: number, y: number, w = 1, h = 1, c = "#fff") => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};
/** A filled box with its corners knocked off by `r` pixel steps. */
export const round = (g: G, x: number, y: number, w: number, h: number, r: number, c = "#fff") => {
  for (let j = 0; j < h; j++) {
    const edge = Math.min(j, h - 1 - j);
    const cut = edge >= r ? 0 : Math.round(r - Math.sqrt(Math.max(0, r * r - (r - edge - 0.5) ** 2)));
    px(g, x + cut, y + j, w - cut * 2, 1, c);
  }
};
/** 1px checker. */
export const dither = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  for (let j = y; j < y + h; j++) for (let i = x + ((x + j) & 1); i < x + w; i += 2) px(g, i, j, 1, 1, c);
};

// the scenes were drawn in black and white; give them Nadir's night colours
function tint(g: G, w: number, h: number) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128 || d[i] !== d[i + 1] || d[i] !== d[i + 2]) continue;
    const c = d[i] > 200 ? [191, 239, 255] : d[i] < 40 ? [11, 6, 32] : [122, 100, 190];
    d.set(c, i);
  }
  g.putImageData(img, 0, 0);
}

export default function Stage({ w, h, draw, label, className }: { w: number; h: number; draw: (g: G, t: number) => void; label?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fn = useRef(draw);
  fn.current = draw;
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = () => {
      g.clearRect(0, 0, w, h);
      fn.current(g, still ? 0 : performance.now());
      tint(g, w, h);
    };
    paint();
    const timer = window.setInterval(paint, 70);
    return () => window.clearInterval(timer);
  }, [w, h]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      className={`pixelated scene ${className ?? ""}`}
      style={{ width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})` }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
