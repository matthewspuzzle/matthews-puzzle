// Now and then a pigeon, or a few, crosses the welcome screen's sky.
import { useEffect, useRef } from "react";
import { pigeon } from "../pixel/sprites";
import { unit } from "./drag";

type Bird = { x: number; y: number; v: number; n: 1 | 2; phase: number };

export default function Flock() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!;
    const stage = canvas.parentElement!;
    const g = canvas.getContext("2d")!;
    let birds: Bird[] = [];
    let next = performance.now() + 1200;
    let last = performance.now();
    let raf = 0;
    const size = () => {
      canvas.width = Math.ceil(stage.clientWidth / unit);
      canvas.height = Math.ceil(stage.clientHeight / unit);
      canvas.style.width = `${canvas.width * unit}px`;
      canvas.style.height = `${canvas.height * unit}px`;
    };
    const launch = () => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const count = Math.random() < 0.6 ? 1 : Math.random() < 0.7 ? 2 : 3;
      const n = Math.random() < 0.65 ? 2 : 1;
      const y = 12 + Math.random() * canvas.height * 0.4;
      const v = dir * (28 + Math.random() * 18);
      for (let i = 0; i < count; i++)
        birds.push({ x: (dir > 0 ? -30 : canvas.width + 4) - dir * i * 22, y: y + (i % 2) * 10 + i * 3, v, n, phase: Math.random() * 9 });
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (now >= next && !birds.length) launch();
      g.clearRect(0, 0, canvas.width, canvas.height);
      const before = birds.length;
      birds = birds.filter((b) => {
        b.x += b.v * dt;
        const f = Math.floor(now / 130 + b.phase) % 2 ? 1 : 2;
        const y = b.y + Math.round(Math.sin(now / 420 + b.phase) * 2);
        g.drawImage(pigeon(f, b.n, b.v > 0, 0xb8b8b8), Math.round(b.x), Math.round(y));
        return b.v > 0 ? b.x < canvas.width + 80 : b.x > -100;
      });
      if (before && !birds.length) next = now + 4000 + Math.random() * 9000;
    };
    const observer = new ResizeObserver(size);
    observer.observe(stage);
    size();
    raf = requestAnimationFrame(frame);
    return () => { observer.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} className="flock pixelated" aria-hidden />;
}
