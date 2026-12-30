// The pigeon loft: the birds still at home, and the empty places of those away.
import { pigeon } from "../../pixel/sprites";
import Stage, { dither, px, type G } from "./Stage";

export default function Loft({ home, total, away, label }: { home: number; total: number; away: boolean; label: string }) {
  const W = 160;
  const draw = (g: G, t: number) => {
    // roof and posts
    for (let i = 0; i < 80; i += 1) {
      px(g, i, 14 - Math.floor(i / 6), 1, 2);
      px(g, W - 1 - i, 14 - Math.floor(i / 6), 1, 2);
    }
    px(g, 8, 14, 3, 46);
    px(g, W - 11, 14, 3, 46);
    px(g, 4, 46, W - 8, 3);
    dither(g, 4, 49, W - 8, 3, "#777");
    for (let i = 0; i < total; i++) {
      const x = Math.round((W * (i + 1)) / (total + 1)) - 15;
      if (i < home) {
        const bob = Math.floor(t / 500 + i * 1.7) % 5 === 0 ? 1 : 0;
        const art = pigeon(0, 3, i % 2 === 1);
        g.drawImage(art, x + Math.round((30 - art.width) / 2), 46 - art.height + 2 + bob);
      } else {
        // a loose feather where a bird sat
        for (let k = 0; k < 8; k++) px(g, x + 10 + k, 45 - Math.floor(k / 2), 2, 1, "#777");
      }
    }
    if (away) {
      const f = Math.floor(t / 130) % 2 ? 1 : 2;
      g.drawImage(pigeon(f, 1, true, 0x999999), ((t / 28) % (W + 40)) - 20, 17 + Math.round(Math.sin(t / 300) * 3));
    }
    // seed tray
    px(g, W / 2 - 14, 56, 28, 3);
    dither(g, W / 2 - 12, 54, 24, 2, "#bbb");
  };
  return <Stage w={W} h={60} draw={draw} label={label} />;
}
