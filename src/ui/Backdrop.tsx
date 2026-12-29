// The sky behind the welcome screen, drawn in grey game pixels.
import { useEffect, useRef } from "react";
import type { Weather } from "../game/weather";
import { unit } from "./drag";

const CLOUD = [
  "..........XXXXXX..........",
  "........XX......XX........",
  ".....XXX..........X.......",
  "...XX..............XXXX...",
  "..X....................X..",
  ".X......................X.",
  "X........................X",
  "X........................X",
  ".XXXXXXXXXXXXXXXXXXXXXXXX.",
];

// a repeatable scatter, so things stay put from frame to frame
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function Backdrop({ weather }: { weather: Weather }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let timer = 0;

    const rect = (x: number, y: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(Math.floor(x), Math.floor(y), w, h);
    };
    const disc = (cx: number, cy: number, r: number, c: string, skip?: (x: number, y: number) => boolean) => {
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && !skip?.(x, y)) rect(cx + x, cy + y, 1, 1, c);
    };

    const draw = () => {
      const t = still ? 7 : performance.now() / 1000;
      const { sky, day, wind } = weather;
      g.clearRect(0, 0, W, H);
      const slant = Math.min(0.8, wind / 50);

      if (sky === "clear" || sky === "cloudy") {
        const cx = W - Math.min(34, W * 0.14);
        const cy = Math.min(34, H * 0.12);
        if (day) {
          disc(cx, cy, 11, "#6a6a6a");
          const reach = Math.floor(t * 2) % 2;
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            for (let r = 15 + reach; r < 21 + reach; r++) rect(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), 1, 1, "#6a6a6a");
          }
        } else {
          disc(cx, cy, 11, "#777", (x, y) => (x - 6) ** 2 + (y + 3) ** 2 <= 100);
          for (let i = 0; i < (W * H) / 1400; i++) {
            const x = hash(i) * W;
            const y = hash(i + 500) * H;
            const twinkle = Math.sin(t * 1.5 + i) > 0.7;
            rect(x, y, 1, 1, twinkle ? "#999" : "#555");
            if (twinkle && i % 5 === 0) { rect(x - 1, y, 3, 1, "#777"); rect(x, y - 1, 1, 3, "#777"); }
          }
        }
      }

      const clouds = sky === "clear" ? 0 : sky === "cloudy" ? 3 : sky === "fog" ? 0 : Math.max(5, Math.round(W / 55));
      for (let i = 0; i < clouds; i++) {
        const scale = i % 3 === 0 ? 2 : 1;
        const span = W + 60;
        const x = ((hash(i + 40) * span + t * (2 + wind / 6) * (0.6 + hash(i))) % span) - 54;
        const y = 4 + hash(i + 80) * H * (sky === "cloudy" ? 0.3 : 0.18);
        CLOUD.forEach((row, j) => [...row].forEach((c, k) => c === "X" && rect(x + k * scale, y + j * scale, scale, scale, i % 2 ? "#444" : "#5a5a5a")));
      }

      if (sky === "fog") {
        for (let j = 0, y = 6; y < H; j++, y += 9) {
          const off = (t * (j % 2 ? 4 : -3) + hash(j) * 200) % 40;
          for (let x = -40; x < W + 40; x += 40) rect(x + off, y, 18 + Math.floor(hash(j + x) * 16), 2, j % 3 ? "#333" : "#4a4a4a");
        }
      }

      if (sky === "drizzle" || sky === "rain" || sky === "storm") {
        const len = sky === "drizzle" ? 2 : 5;
        const speed = sky === "drizzle" ? 45 : 110;
        const count = (W * H) / (sky === "drizzle" ? 700 : sky === "storm" ? 260 : 420);
        for (let i = 0; i < count; i++) {
          const y = (hash(i) * (H + 20) + t * speed * (0.8 + hash(i + 3) * 0.4)) % (H + 20) - 10;
          const x = (hash(i + 900) * W + y * slant) % W;
          for (let k = 0; k < len; k++) rect(x + Math.round(k * slant), y + k, 1, 1, i % 3 ? "#4c4c4c" : "#6a6a6a");
        }
        // one short flash every seven seconds, never when motion is reduced
        if (sky === "storm" && !still && t % 7 < 0.25) {
          let x = hash(Math.floor(t / 7)) * W;
          for (let y = 0; y < H * 0.5; y += 4) {
            const step = hash(y + Math.floor(t / 7)) > 0.5 ? 3 : -3;
            for (let k = 0; k < 4; k++) rect(x + (step * k) / 4, y + k, 2, 1, "#999");
            x += step;
          }
        }
      }

      if (sky === "snow") {
        for (let i = 0; i < (W * H) / 500; i++) {
          const y = (hash(i) * H + t * (8 + hash(i + 7) * 10)) % H;
          const x = (((hash(i + 300) * W + Math.sin(t + i) * 4 + t * wind * 0.3) % W) + W) % W;
          rect(x, y, 1, 1, "#777");
          if (i % 4 === 0) { rect(x - 1, y, 3, 1, "#777"); rect(x, y - 1, 1, 3, "#777"); }
        }
      }
    };

    const size = () => {
      W = canvas.width = Math.ceil(canvas.parentElement!.clientWidth / unit);
      H = canvas.height = Math.ceil(canvas.parentElement!.clientHeight / unit);
      canvas.style.width = `${W * unit}px`;
      canvas.style.height = `${H * unit}px`;
      draw();
    };
    const observer = new ResizeObserver(size);
    observer.observe(canvas.parentElement!);
    size();
    if (!still) timer = window.setInterval(draw, 80);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [weather]);

  return <canvas ref={ref} className="backdrop pixelated" aria-hidden />;
}
