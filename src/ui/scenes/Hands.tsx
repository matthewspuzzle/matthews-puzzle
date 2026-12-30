// Your own two hands, holding whatever you have picked up.
import { enlarge, toPath } from "../../pixel/epx";

// 'O' white, 'X' black: a mitten with its thumb up, on a striped cuff
const HAND = [
  "................",
  "....XXXX........",
  "...XOOOOX.......",
  "...XOOOOX.......",
  "...XOOOOX.......",
  "...XOOOOXXXXXX..",
  "...XOOOOXOOOOOX.",
  ".XXXOOOOXXXXXXX.",
  ".XOOOOOOOOOOOOX.",
  ".XOOOOOOOXXXXXX.",
  ".XOOOOOOOOOOOOX.",
  "..XOOOOOOXXXXXX.",
  "..XOOOOOOOOOOX..",
  "...XXXXXXXXXX...",
  "...XOXOXOXOXX...",
  "...XXXXXXXXXX...",
  "................",
];
const W = HAND[0].length;
const H = HAND.length;
// 1 white, 2 black; a white rim outside the black line keeps it visible on black
const cells = Uint32Array.from({ length: W * H }, (_, i) => {
  const x = i % W;
  const y = Math.floor(i / W);
  const c = HAND[y][x];
  if (c !== ".") return c === "O" ? 1 : 2;
  return [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => HAND[y + dy]?.[x + dx] === "X")) ? 1 : 0;
});
const big = enlarge({ w: W, h: H, d: cells }, 2);
const white = toPath({ ...big, d: big.d.map((v) => (v === 1 ? 1 : 0)) });
const black = toPath({ ...big, d: big.d.map((v) => (v === 2 ? 1 : 0)) });

const Hand = ({ side }: { side: "left" | "right" }) => (
  <svg className={`hand ${side}`} viewBox={`0 0 ${big.w} ${big.h}`} shapeRendering="crispEdges" aria-hidden>
    <path fill="#bfefff" d={white} />
    <path fill="#1b1041" d={black} />
  </svg>
);
export default function Hands() {
  return (
    <>
      <Hand side="left" />
      <Hand side="right" />
    </>
  );
}
