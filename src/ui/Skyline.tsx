// The chosen city's skyline along the bottom of the welcome screen, one canvas
// pixel to one game pixel. Its windows light up by the browser's local clock.
import { useEffect, useRef } from "react";
import { LANDMARKS, cityAt, type Pen } from "../game/skyline";
import type { Sky } from "../game/weather";
import { unit } from "./drag";

const LIGHTS = ["#ffe45e", "#ff4fd8", "#35f0ff", "#8dff6a"];
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const NADIR = { id: "nadir", marks: ["taipei101", "shtower", "pearl"] } as NonNullable<ReturnType<typeof cityAt>>;
const night = () => {
  const h = new Date().getHours();
  return h >= 18 || h < 6;
};

export default function Skyline({ lat, lon, sky, negative }: { lat: number; lon: number; sky: Sky | null; negative: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // an unknown spot, or none, shows Nadir's own towers
  const city = cityAt(lat, lon) ?? NADIR;

  useEffect(() => {
    if (!city) return;
    const canvas = ref.current!;
    const stage = canvas.parentElement!;
    const g = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    // 0 sky, 1 distant blocks, 2 landmarks
    let mask = new Uint8Array(0);

    const set = (x: number, y: number, v: number) => {
      if (x >= 0 && x < W && y >= 0 && y < H) mask[y * W + x] = v;
    };

    const build = () => {
      mask = new Uint8Array(W * H);
      const seed = [...city.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 997;
      // ordinary blocks behind
      for (let x = 0, i = 0; x < W; i++) {
        const w = 7 + Math.floor(hash(seed + i) * 12);
        const h = Math.floor(H * (0.07 + hash(seed + i + 50) * 0.2));
        for (let a = x; a < x + w - 1; a++) for (let b = H - h; b < H; b++) set(a, b, 1);
        x += w;
      }
      // landmarks in front, spread evenly and sized to their share of the width
      const n = city.marks.length;
      // on wide screens the landmarks keep to the sides, clear of the menu
      const places = W < 420 ? city.marks.map((_, i) => (i + 0.5) / n) : n === 1 ? [0.18] : n === 2 ? [0.16, 0.84] : [0.09, 0.25, 0.83];
      const k = Math.min(H / 100, W / (W < 420 ? n : 6) / 62);
      city.marks.forEach((name, i) => {
        const cx = Math.round(W * places[i]);
        const X = (x: number) => Math.round(cx + x * k);
        const Y = (y: number) => Math.round(H - 1 - y * k);
        const span = (x: number, w: number, y: number) => {
          const half = (Math.max(0, w) * k) / 2;
          const from = Math.round(cx + x * k - half);
          const to = Math.max(from + 1, Math.round(cx + x * k + half));
          for (let a = from; a < to; a++) set(a, y, 2);
        };
        const line: Pen["line"] = (x0, y0, x1, y1) => {
          const steps = Math.max(1, Math.abs(X(x1) - X(x0)), Math.abs(Y(y1) - Y(y0)));
          for (let s = 0; s <= steps; s++) set(Math.round(X(x0) + ((X(x1) - X(x0)) * s) / steps), Math.round(Y(y0) + ((Y(y1) - Y(y0)) * s) / steps), 2);
        };
        const taper: Pen["taper"] = (x, w0, w1, h, y = 0) => {
          const top = Y(y + h);
          const bottom = Y(y);
          for (let row = top; row <= bottom; row++) {
            const f = bottom === top ? 0 : (bottom - row) / (bottom - top);
            span(x, w0 + (w1 - w0) * f, row);
          }
        };
        const disc: Pen["disc"] = (x, y, r) => {
          const R = r * k;
          for (let b = Math.floor(-R); b <= R; b++) for (let a = Math.floor(-R); a <= R; a++) if (a * a + b * b <= R * R + R * 0.5) set(X(x) + a, Y(y) + b, 2);
        };
        LANDMARKS[name]({
          box: (x, w, h, y = 0) => taper(x, w, w, h, y),
          taper,
          disc,
          line,
          dome: (x, r, y) => {
            for (let row = Y(y + r); row <= Y(y); row++) {
              const up = (Y(y) - row) / k;
              span(x, 2 * Math.sqrt(Math.max(0, r * r - up * up)), row);
            }
          },
          ring: (x, y, r) => {
            for (let a = 0; a < 360; a += 2) set(X(x + Math.cos((a * Math.PI) / 180) * r), Y(y + Math.sin((a * Math.PI) / 180) * r), 2);
          },
        });
      });
    };

    const draw = () => {
      if (!W || !H) return;
      const dark = night();
      const t = still ? 0 : Math.floor(performance.now() / 1600);
      // neon by night; the colours sink into the murk with the weather
      let [far, front] = dark ? ["#24144f", "#3a1c78"] : ["#35207a", "#5a2fa8"];
      if (sky === "overcast" || sky === "rain" || sky === "drizzle") [far, front] = dark ? ["#1c1440", "#2c2064"] : ["#2a2060", "#433590"];
      if (sky === "storm") [far, front] = ["#181038", "#2a1c5c"];
      if (sky === "fog") [far, front] = ["#2a2450", "#453c74"];
      // swapped colours put the city on pale paper
      if (negative) [far, front] = dark ? ["#9a88d8", "#6a52c0"] : ["#d8ccff", "#b09ce8"];
      g.clearRect(0, 0, W, H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = mask[y * W + x];
          if (!v) continue;
          // fog thins the upper storeys away
          if (sky === "fog" && y < H * 0.55 && (x + y) % 2) continue;
          const roof = y === 0 || !mask[(y - 1) * W + x];
          g.fillStyle = sky === "snow" && roof ? (negative ? "#7a68c0" : "#cfe6ff") : v === 2 ? front : far;
          g.fillRect(x, y, 1, 1);
          // windows: a regular grid, kept off the outline
          const inside = x % 3 === 1 && y % 4 === 2 && mask[y * W + x - 1] === v && mask[y * W + x + 1] === v && !roof;
          if (!inside) continue;
          const id = y * W + x;
          if (dark) {
            // a few windows switch on and off now and then
            const turn = hash(id + 3) > 0.92 ? Math.floor((t + hash(id) * 9) / 3) : 0;
            if (hash(id + turn * 13) > 0.52) continue;
            g.fillStyle = LIGHTS[Math.floor(hash(id + 17) * LIGHTS.length)];
          } else g.fillStyle = negative ? "#f3efff" : "#1f8fb8";
          g.fillRect(x, y, 1, 1);
        }
    };

    const size = () => {
      const caption = stage.querySelector<HTMLElement>(".sky-caption")?.offsetHeight ?? 0;
      W = canvas.width = Math.ceil(stage.clientWidth / unit);
      H = canvas.height = Math.max(24, Math.min(150, Math.floor((stage.clientHeight * 0.34) / unit)));
      canvas.style.width = `${W * unit}px`;
      canvas.style.height = `${H * unit}px`;
      canvas.style.bottom = `${caption}px`;
      build();
      draw();
    };
    const observer = new ResizeObserver(size);
    observer.observe(stage);
    const caption = stage.querySelector(".sky-caption");
    if (caption) observer.observe(caption);
    size();
    const timer = window.setInterval(draw, 800);
    return () => { observer.disconnect(); window.clearInterval(timer); };
  }, [city, sky, negative]);

  if (!city) return null;
  return <canvas ref={ref} className="skyline pixelated" data-city={city.id} aria-hidden />;
}
