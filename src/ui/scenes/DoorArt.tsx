// The door you are looking at, close up.
import Stage, { dither, px, round, type G } from "./Stage";

export default function DoorArt() {
  const draw = (g: G, t: number) => {
    round(g, 10, 0, 44, 52, 12);
    round(g, 12, 2, 40, 50, 11, "#000");
    round(g, 14, 4, 36, 48, 10);
    round(g, 16, 6, 32, 46, 9, "#000");
    for (const x of [24, 32, 40]) px(g, x, 8, 1, 44, "#999");
    for (const y of [16, 40]) { px(g, 16, y, 32, 3); for (const x of [18, 45]) px(g, x, y + 1, 1, 1, "#000"); }
    round(g, 40, 27, 5, 5, 2);
    px(g, 42, 32, 1, 3);
    // eyes peering out: this door can get upset
    if (t % 4200 > 160) { px(g, 26, 24, 2, 3); px(g, 35, 24, 2, 3); }
    else { px(g, 26, 26, 2, 1); px(g, 35, 26, 2, 1); }
    px(g, 0, 52, 64, 2);
    dither(g, 4, 54, 56, 2, "#777");
  };
  return <Stage w={64} h={56} draw={draw} />;
}
