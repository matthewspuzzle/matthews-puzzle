// The Postman in person, behind his counter, with you on this side of it.
import { useEffect, useRef } from "react";
import type { Look } from "../../game/cosmetics";
import { character } from "../../pixel/sprites";
import Stage, { dither, px, round, type G } from "./Stage";

export type Mood = "idle" | "writing" | "done";
const W = 168;
const H = 100;
const K = "#000";

function envelope(g: G, x: number, y: number, w = 20, h = 13) {
  px(g, x - 1, y - 1, w + 2, h + 2, K);
  px(g, x, y, w, h);
  for (let i = 1; i < w / 2; i++) {
    const d = Math.round((i * (h * 0.55)) / (w / 2));
    px(g, x + i, y + d, 1, 1, K);
    px(g, x + w - 1 - i, y + d, 1, 1, K);
  }
  px(g, x + w / 2 - 2, y + h * 0.45, 4, 3, K);
}

function room(g: G) {
  // wallpaper
  for (let y = 4; y < 74; y += 6) for (let x = 3 + (y % 12 === 4 ? 3 : 0); x < W; x += 6) px(g, x, y, 1, 1, "#333");
  // sorting shelves on the left, a POST sign and a clock on the right
  px(g, 4, 10, 36, 45, "#777");
  px(g, 5, 11, 34, 43, K);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const x = 6 + c * 11;
      const y = 12 + r * 14;
      px(g, x, y + 12, 10, 1, "#777");
      px(g, x + 10, y, 1, 14, "#777");
      if ((r * 3 + c) % 4 !== 2) {
        px(g, x + 1, y + 5 + ((r + c) % 2), 8, 6, "#999");
        px(g, x + 2, y + 6 + ((r + c) % 2), 1, 1, K);
        px(g, x + 3, y + 7 + ((r + c) % 2), 4, 1, K);
        px(g, x + 7, y + 6 + ((r + c) % 2), 1, 1, K);
      }
    }
  px(g, 128, 8, 34, 15, "#999");
  px(g, 129, 9, 32, 13, K);
  const POST = ["XXX..XXX..XXX.XXX", "X.X..X.X..X....X.", "XXX..X.X..XXX..X.", "X....X.X....X..X.", "X....XXX..XXX..X."];
  POST.forEach((r, j) => [...r].forEach((c, i) => c === "X" && px(g, 136 + i, 13 + j, 1, 1, "#ddd")));
  round(g, 136, 30, 18, 18, 9, "#999");
  round(g, 137, 31, 16, 16, 8, K);
  px(g, 145, 34, 1, 6);
  px(g, 145, 39, 4, 1);
}

function postman(g: G, t: number, mood: Mood) {
  const bob = Math.floor(t / 800) % 2;
  const writing = mood === "writing";
  const cx = 84;
  const y = bob + (writing ? 2 : 0);
  // shoulders and coat
  round(g, cx - 31, 55 + bob, 62, 30, 9);
  round(g, cx - 29, 57 + bob, 58, 30, 8, K);
  dither(g, cx - 27, 63 + bob, 9, 20, "#666");
  dither(g, cx + 18, 63 + bob, 9, 20, "#666");
  // collar, tie and buttons
  for (let i = 0; i < 9; i++) {
    px(g, cx - 10 + i, 57 + bob + i, 3, 1);
    px(g, cx + 7 - i, 57 + bob + i, 3, 1);
  }
  px(g, cx - 2, 62 + bob, 4, 3);
  px(g, cx - 1, 65 + bob, 2, 6);
  for (const by of [69, 74]) { px(g, cx + 6, by + bob, 2, 2); px(g, cx - 8, by + bob, 2, 2); }
  // satchel strap
  for (let i = 0; i < 28; i++) px(g, cx + 24 - i * 1.4, 57 + bob + i, 3, 1, "#999");
  // neck, ears, head
  px(g, cx - 7, 52 + y, 14, 6);
  round(g, cx - 27, 32 + y, 8, 12, 3);
  round(g, cx + 19, 32 + y, 8, 12, 3);
  round(g, cx - 23, 16 + y, 46, 40, 11);
  // shading down one side
  dither(g, cx + 17, 30 + y, 4, 18, "#888");
  dither(g, cx - 12, 52 + y, 26, 2, "#888");
  // eyes: tall and dark with a glint, blinking now and then
  const blink = t % 3400 < 140;
  const look = writing ? 4 : 0;
  for (const ex of [cx - 12, cx + 6]) {
    if (blink) px(g, ex, 37 + y + look, 6, 2, K);
    else {
      round(g, ex, 32 + y + look, 6, writing ? 7 : 10, 2, K);
      px(g, ex + 1, 33 + y + look, 2, 2);
    }
    // brows
    px(g, ex - 1, 29 + y + (writing ? 3 : mood === "done" ? -1 : 0), 8, 1, K);
  }
  // cheeks, moustache, mouth
  dither(g, cx - 19, 43 + y, 5, 3, "#777");
  dither(g, cx + 14, 43 + y, 5, 3, "#777");
  px(g, cx - 8, 45 + y, 7, 2, K);
  px(g, cx + 1, 45 + y, 7, 2, K);
  px(g, cx - 10, 46 + y, 2, 2, K);
  px(g, cx + 8, 46 + y, 2, 2, K);
  if (mood === "done") { px(g, cx - 4, 49 + y, 8, 1, K); px(g, cx - 3, 50 + y, 6, 1, K); }
  else px(g, cx - 2, 49 + y, 4, 1, K);
  // the peaked cap with its envelope badge
  round(g, cx - 24, 4 + y, 48, 22, 9);
  round(g, cx - 22, 6 + y, 44, 18, 8, K);
  dither(g, cx - 18, 7 + y, 12, 3, "#777");
  px(g, cx - 24, 21 + y, 48, 3);
  envelope(g, cx - 7, 9 + y, 14, 9);
  round(g, cx - 29, 24 + y, 58, 6, 2);
  px(g, cx - 26, 25 + y, 52, 3, K);
  px(g, cx - 18, 26 + y, 14, 1, "#888");
}

function counter(g: G) {
  px(g, 0, 78, W, H - 78, K);
  px(g, 0, 78, W, 3);
  px(g, 2, 82, W - 4, 1, "#999");
  for (let x = 6; x < W; x += 32) {
    px(g, x, 86, 26, 1, "#777");
    px(g, x, 86, 1, 14, "#777");
    px(g, x + 25, 86, 1, 14, "#777");
    dither(g, x + 3, 89, 20, 11, "#2a2a2a");
  }
  // bell and ink pot
  round(g, 140, 70, 16, 10, 6);
  px(g, 138, 78, 20, 2);
  px(g, 147, 67, 2, 3);
  px(g, 143, 73, 2, 4, K);
}

function hand(g: G, x: number, y: number) {
  round(g, x - 1, y - 1, 15, 11, 4, K);
  round(g, x, y, 13, 9, 3);
  for (const i of [3, 6, 9]) px(g, x + i, y + 5, 1, 4, K);
}

export default function PostmanScene({ mood, look, label }: { mood: Mood; look: Look; label: string }) {
  const since = useRef(0);
  const before = useRef(mood);
  useEffect(() => {
    // a sheet slides across the counter the moment it is handed in
    if (mood === "writing" && before.current !== "writing") since.current = performance.now();
    before.current = mood;
  }, [mood]);
  const draw = (g: G, t: number) => {
    room(g);
    postman(g, t, mood);
    counter(g);
    if (mood === "writing") {
      const slide = since.current ? Math.min(1, (performance.now() - since.current) / 600) : 1;
      const x = 36 + Math.round(slide * 32);
      px(g, x, 73, 30, 8);
      for (let i = 0; i < 3; i++) px(g, x + 3, 74 + i * 2, 24 - i * 5, 1, "#777");
      const scratch = slide < 1 ? 0 : Math.round(Math.sin(t / 90) * 4);
      hand(g, 52, 72);
      hand(g, 92 + scratch, 71);
      for (let i = 0; i < 12; i++) px(g, 92 + scratch + i, 77 - i, 2, 1, i < 2 ? "#888" : "#fff");
    } else if (mood === "done") {
      hand(g, 48, 74);
      const lift = Math.floor(t / 600) % 2;
      envelope(g, 96, 58 + lift, 30, 19);
      hand(g, 112, 73 + lift);
    } else {
      hand(g, 50, 73);
      hand(g, 105, 73);
    }
    // you, seen from behind, at the near side of the counter
    // a dark rim keeps your figure apart from the counter
    const you = character(look, "up", 0, Math.floor(t / 600) % 2, 2);
    g.filter = "brightness(0)";
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.drawImage(you, 4 + dx, 42 + dy);
    g.filter = "none";
    g.drawImage(you, 4, 42);
  };
  return <Stage w={W} h={H} draw={draw} label={label} />;
}
