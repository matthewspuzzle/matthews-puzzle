// The fan of typebars inside the typewriter; the pressed key's bar strikes.
import Stage, { px, round, type G } from "./Stage";

export default function TypeBasket({ struck }: { struck: string }) {
  const draw = (g: G) => {
    const bars = 19;
    const hit = struck ? struck.charCodeAt(0) % bars : -1;
    const line = (x0: number, y0: number, x1: number, y1: number, c: string) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) px(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1, 1, c);
    };
    for (let i = 0; i < bars; i++) {
      const a = Math.PI * (0.08 + (0.84 * i) / (bars - 1));
      const x = Math.round(70 - Math.cos(a) * 58);
      const y = Math.round(4 + Math.sin(a) * 22);
      if (i === hit) {
        line(x, y, 70, 2, "#fff");
        px(g, 68, 0, 5, 4);
      } else {
        line(x, y, Math.round(x + (70 - x) * 0.45), Math.round(y + (2 - y) * 0.45), "#777");
        px(g, x - 1, y - 1, 3, 3, "#aaa");
      }
    }
    // ribbon spools
    for (const x of [2, 120]) {
      round(g, x, 4, 18, 18, 9);
      round(g, x + 2, 6, 14, 14, 7, "#000");
      round(g, x + 6, 10, 6, 6, 3);
    }
  };
  return <Stage w={140} h={28} draw={draw} />;
}
