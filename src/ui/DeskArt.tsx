// A lender at their own table, cut from the very art of the shop floor: the same
// desk, lamp and telephone (or study pile) that stand on the map.
import { useEffect, useRef } from "react";
import { PROPS, px } from "../pixel/room";
import { JIMMY, KHALID, LANG, person } from "../pixel/folk";
import type { StaffId } from "../game/people";

const W = 56;
const H = 48;
/** Left edge of each desk on the floor plan, the line it stands on, and its owner. */
const DESK = {
  jimmy: { x: 8, y: 200, line: 218, body: JIMMY },
  lang: { x: 306, y: 200, line: 218.1, body: LANG },
  khalid: { x: 62, y: 213, line: 230, body: KHALID },
};

export default function DeskArt({ id, label, talking }: { id: StaffId; label: string; talking?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const desk = DESK[id];
    const prop = PROPS.find((p) => p.y === desk.line);
    const paint = () => {
      const time = performance.now();
      g.setTransform(1, 0, 0, 1, 0, 0);
      // wainscot behind, oak boards underfoot
      px(g, 0, 0, W, H, "#c9b795");
      px(g, 0, 14, W, 14, "#6b4428");
      px(g, 0, 14, W, 2, "#a37347");
      for (let x = 2; x < W; x += 18) px(g, x, 18, 14, 8, "#7c5233");
      for (let y = 28; y < H; y += 6) {
        px(g, 0, y, W, 6, y % 12 === 4 ? "#96673c" : "#8b5d35");
        px(g, 0, y + 5, W, 1, "#5d3c20");
      }
      g.setTransform(1, 0, 0, 1, -(desk.x - 5), -(desk.y - 26));
      const bob = Math.floor(time / (talking ? 220 : 700)) % 2;
      person(g, desk.x + 15, desk.y - 23, desk.body, { dir: "down", bob });
      prop?.draw(g, time);
    };
    paint();
    const timer = window.setInterval(paint, talking ? 220 : 350);
    return () => window.clearInterval(timer);
  }, [id, talking]);
  return <canvas ref={ref} width={W} height={H} className="pixelated desk-art" role="img" aria-label={label} />;
}
