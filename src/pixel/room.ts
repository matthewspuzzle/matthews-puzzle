// The shop as it would look in 1980, in pixels: oak boards, plaster and
// wainscot, leather spines, brass, and lamplight.
import { H, W } from "../game/room";
import data from "../game/original.json";
import type { G } from "./folk";

export const px = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};
const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263, 1274126177) >>> 0) % 1000) / 1000;

const SPINES = ["#6e2a26", "#254b3c", "#22385a", "#8a6a3c", "#a8772f", "#4b3553", "#7b7566", "#5a3820", "#933f2a", "#31535c"];

function shelves(g: G, x: number, y: number, w: number, h: number, seed: number) {
  px(g, x, y, w, h, "#3a2517");
  px(g, x + 2, y + 2, w - 4, h - 4, "#1f130c");
  const rows = 3;
  const rh = Math.floor((h - 4) / rows);
  for (let r = 0; r < rows; r++) {
    const floor = y + 2 + (r + 1) * rh - 2;
    for (let a = x + 3, n = 0; a < x + w - 4; n++) {
      const k = noise(seed + r * 31, n);
      const bw = 2 + Math.floor(k * 3);
      const bh = rh - 3 - Math.floor(noise(n, seed + r) * 4);
      if (a + bw > x + w - 3) break;
      if (k > 0.93) { a += 3; continue; }
      const c = SPINES[Math.floor(noise(n + 5, r + seed) * SPINES.length)];
      px(g, a, floor - bh, bw, bh, c);
      px(g, a, floor - bh, 1, bh, "#ffffff22");
      px(g, a, floor - bh + 2, bw, 1, "#d6b266");
      if (bh > 7) px(g, a, floor - 3, bw, 1, "#d6b26699");
      a += bw + 1;
    }
    px(g, x + 2, floor, w - 4, 2, "#7a5232");
    px(g, x + 2, floor + 2, w - 4, 1, "#00000066");
  }
  px(g, x, y, w, 2, "#8a6040");
}

/** Walls, floors and everything fixed to them. */
function backdrop(g: G) {
  // no bare canvas anywhere: the beam and the stairwell behind everything
  px(g, 0, 0, W, H, "#4a2f1d");
  // upstairs wall: faded olive paper with a narrow stripe
  px(g, 0, 0, W, 40, "#6d6a4e");
  for (let x = 3; x < W; x += 9) px(g, x, 0, 2, 40, "#77735a");
  px(g, 0, 36, W, 4, "#4a2f1d");
  // upstairs boards
  px(g, 0, 40, W, 26, "#7d5634");
  for (let y = 40; y < 66; y += 5) {
    px(g, 0, y, W, 1, "#5c3d23");
    for (let x = (y * 7) % 41; x < W; x += 47) px(g, x, y, 1, 5, "#5c3d23");
  }
  // ground wall: cream plaster above an oak wainscot
  px(g, 0, 74, W, 52, "#c9b795");
  for (let i = 0; i < 500; i++) px(g, noise(i, 1) * W, 74 + noise(i, 2) * 36, 1, 1, noise(i, 3) > 0.5 ? "#d6c6a6" : "#bba884");
  px(g, 0, 108, W, 18, "#6b4428");
  for (let x = 2; x < W; x += 20) {
    px(g, x, 111, 16, 12, "#7c5233");
    px(g, x, 111, 16, 1, "#946641");
    px(g, x, 122, 16, 1, "#4e301c");
  }
  px(g, 0, 108, W, 2, "#a37347");
  px(g, 0, 124, W, 2, "#3b2415");
  // the shop floor: oak planks, each its own shade
  const woods = ["#96673c", "#8b5d35", "#9f7044", "#85572f", "#936339"];
  for (let row = 0, y = 126; y < H; row++, y += 8) {
    let x = -Math.floor(noise(row, 9) * 40);
    for (let n = 0; x < W; n++) {
      const len = 34 + Math.floor(noise(row, n) * 40);
      px(g, x, y, len, 8, woods[Math.floor(noise(n, row + 3) * woods.length)]);
      px(g, x, y, 1, 8, "#5d3c20");
      px(g, x + 3, y + 2 + (n % 4), Math.floor(len * 0.4), 1, "#00000018");
      px(g, x + 8, y + 5, Math.floor(len * 0.25), 1, "#ffffff14");
      x += len;
    }
    px(g, 0, y + 7, W, 1, "#5d3c2088");
  }
  // a worn rug before the counter
  px(g, 92, 204, 176, 62, "#6d2b26");
  px(g, 96, 208, 168, 54, "#c2a066");
  px(g, 98, 210, 164, 50, "#7e342c");
  for (let x = 104; x < 258; x += 14) for (let y = 216; y < 256; y += 14) {
    px(g, x + 3, y, 2, 8, "#31496b");
    px(g, x, y + 3, 8, 2, "#31496b");
    px(g, x + 3, y + 3, 2, 2, "#d9bd85");
  }
  for (let y = 206; y < 264; y += 3) {
    px(g, 89, y, 3, 1, "#d9c59a");
    px(g, 268, y, 3, 1, "#d9c59a");
  }
  // the library along the back wall
  [6, 52, 98, 144].forEach((x, i) => shelves(g, x, 74, 44, 50, i * 17 + 3));
  // the city map in its walnut frame
  px(g, 196, 80, 60, 38, "#4a2c18");
  px(g, 198, 82, 56, 34, "#b98d4a");
  px(g, 200, 84, 52, 30, "#e5d6ab");
  for (let x = 206; x < 250; x += 9) px(g, x, 84, 1, 30, "#a9966c");
  for (let y = 90; y < 114; y += 7) px(g, 200, y, 52, 1, "#a9966c");
  for (let y = 84; y < 114; y++) px(g, 241 + Math.round(Math.sin(y / 4) * 2), y, 4, 1, "#6f94a3");
  [[210, 93, "#9c3b2e"], [221, 101, "#4f7a45"], [231, 87, "#b07a22"], [215, 107, "#3d5a86"]].forEach(([x, y, c]) => px(g, x as number, y as number, 3, 3, c as string));
  // the pigeons' window
  px(g, 264, 76, 38, 44, "#5a3820");
  px(g, 300, 120, 2, 2, "#3b2415");
  // the stairs up
  for (let i = 0; i < 12; i++) {
    const y = 58 + i * 6;
    px(g, 316, y, 36, 6, "#8d6139");
    px(g, 316, y, 36, 2, "#b0815080");
    px(g, 316, y + 4, 36, 2, "#4e301c");
    px(g, 327, y, 14, 4, "#7e342c");
  }
  px(g, 314, 44, 3, 88, "#4a2f1d");
  px(g, 351, 44, 3, 88, "#4a2f1d");
  // upstairs: the administrator's door, notices, a clock and a sand bucket
  px(g, 128, 4, 24, 36, "#4a2f1d");
  px(g, 130, 6, 20, 34, "#714a2c");
  px(g, 133, 10, 14, 10, "#a9c0bd");
  px(g, 145, 26, 2, 3, "#d6b266");
  px(g, 160, 10, 34, 20, "#8a6040");
  px(g, 163, 13, 12, 14, "#e8dcc0");
  px(g, 178, 12, 12, 11, "#d9cfae");
  px(g, 220, 10, 16, 16, "#4a2f1d");
  px(g, 222, 12, 12, 12, "#efe6cf");
  px(g, 228, 14, 1, 5, "#222");
  px(g, 228, 18, 4, 1, "#222");
  px(g, 250, 44, 10, 10, "#8e2f25");
  px(g, 251, 43, 8, 2, "#c9b486");
}

/** The building beyond the walls of the room, drawn once, so that no screen has bare edges.
 *  `mx` and `my` are the art pixels showing past each side. */
export function surround(g: G, mx: number, my: number) {
  g.setTransform(1, 0, 0, 1, mx, my);
  const left = -mx, right = W + mx, wide = right - left;
  px(g, left, -my, wide, H + my * 2, "#2a1b11");
  // rafters above
  for (let y = -8; y > -my - 8; y -= 8) { px(g, left, y, wide, 7, "#38251a"); for (let x = left + ((-y * 5) % 43); x < right; x += 43) px(g, x, y, 1, 7, "#24170e"); }
  px(g, left, 0, wide, 40, "#6d6a4e");
  for (let x = 3 - Math.ceil(mx / 9 + 1) * 9; x < right; x += 9) px(g, x, 0, 2, 40, "#77735a");
  px(g, left, 36, wide, 4, "#4a2f1d");
  px(g, left, 40, wide, 26, "#7d5634");
  for (let y = 40; y < 66; y += 5) { px(g, left, y, wide, 1, "#5c3d23"); for (let x = left + ((y * 7) % 41); x < right; x += 47) px(g, x, y, 1, 5, "#5c3d23"); }
  px(g, left, 74, wide, 52, "#c9b795");
  px(g, left, 108, wide, 18, "#6b4428");
  px(g, left, 108, wide, 2, "#a37347");
  px(g, left, 124, wide, 2, "#3b2415");
  for (let x = left; x < right; x += 20) px(g, x, 111, 16, 12, "#7c5233");
  const woods = ["#96673c", "#8b5d35", "#9f7044", "#85572f", "#936339"];
  for (let row = 0, y = 126; y < H + my; row++, y += 8) {
    for (let x = left - Math.floor(noise(row, 9) * 40), n = 0; x < right; n++) {
      const len = 34 + Math.floor(noise(row, n) * 40);
      px(g, x, y, len, 8, woods[Math.floor(noise(n, row + 3) * woods.length)]);
      px(g, x, y, 1, 8, "#5d3c20");
      x += len;
    }
    px(g, left, y + 7, wide, 1, "#5d3c2088");
  }
  // the balcony rail and the beam carry on
  for (let x = 2 - Math.ceil(mx / 10 + 1) * 10; x < right; x += 10) px(g, x, 54, 2, 12, "#5a3820");
  px(g, left, 52, wide, 3, "#a37347");
  px(g, left, 65, wide, 9, "#4a2f1d");
  px(g, left, 65, wide, 2, "#7a5232");
  // stock rooms either side: more shelves, windows, pictures and crates
  const bay = (x: number, n: number) => {
    if (n % 3 === 1) {
      px(g, x + 6, 78, 30, 38, "#5a3820"); px(g, x + 9, 81, 24, 16, "#8fbad0"); px(g, x + 9, 97, 24, 16, "#c6dde2"); px(g, x + 20, 81, 2, 32, "#5a3820"); px(g, x + 6, 116, 30, 3, "#a37347");
      px(g, x + 8, 8, 26, 22, "#4a2f1d"); px(g, x + 10, 10, 22, 18, "#b98d4a"); px(g, x + 12, 12, 18, 14, "#31535c"); px(g, x + 16, 20, 10, 6, "#47693c");
      // a crate of returns
      px(g, x + 8, 168, 28, 18, "#7c5233"); px(g, x + 8, 168, 28, 2, "#a37347"); px(g, x + 8, 176, 28, 1, "#4e301c");
      SPINES.slice(0, 4).forEach((c, i) => px(g, x + 11 + i * 6, 163 + (i % 2) * 2, 5, 6, c));
    } else {
      shelves(g, x, 74, 44, 50, n * 29 + 11);
      shelves(g, x + 4, 6, 36, 32, n * 13 + 5);
      if (n % 3 === 2) { px(g, x + 14, 236, 16, 12, "#a0563a"); px(g, x + 13, 236, 18, 2, "#b86a48"); for (const [dx, dy] of [[10, 224], [18, 220], [26, 226], [16, 229]]) { px(g, x + dx, dy, 8, 8, "#47693c"); px(g, x + dx + 1, dy, 4, 2, "#66894f"); } }
    }
  };
  for (let n = 0; n * 46 < mx; n++) { bay(-52 - n * 46, n); bay(W + 8 + n * 46, n + 1); }
  // dimmed, so the room itself is plainly the stage
  px(g, left, -my, wide, H + my * 2, "#1a0f0888");
  // the posts and sill that close the room in
  for (const x of [-5, W]) { px(g, x, -3, 5, H + 6, "#3a2517"); px(g, x + (x < 0 ? 4 : 0), -3, 1, H + 6, "#b98d4a"); }
  px(g, -5, -3, W + 10, 3, "#3a2517");
  px(g, -5, H, W + 10, 3, "#3a2517");
  g.setTransform(1, 0, 0, 1, 0, 0);
}

let still: HTMLCanvasElement | null = null;
export function room(g: G, hour: number, time: number, pigeonsHome: number) {
  if (!still) {
    still = document.createElement("canvas");
    still.width = W;
    still.height = H;
    backdrop(still.getContext("2d")!);
  }
  g.drawImage(still, 0, 0);
  // the sky outside follows the hour
  const sky = hour > 0.82 ? ["#1d2540", "#32395c"] : hour > 0.62 ? ["#c97a45", "#e8a862"] : ["#8fbad0", "#c6dde2"];
  const window = (x: number, y: number, w: number, h: number) => {
    px(g, x, y, w, h, sky[0]);
    px(g, x, y + h / 2, w, Math.ceil(h / 2), sky[1]);
    for (let i = 0; i < w; i += 7) px(g, x + i, y + h - 6 - ((i * 13) % 7), 6, 6 + ((i * 13) % 7), "#4c4250");
    px(g, x + w / 2 - 1, y, 2, h, "#5a3820");
  };
  window(267, 79, 32, 34);
  window(270, 8, 34, 24);
  px(g, 266, 112, 34, 3, "#a37347");
  const bird = (data.bird as string[][])[Math.floor(time / 700) % 2];
  for (let i = 0; i < pigeonsHome; i++)
    bird.forEach((row, j) => [...row].forEach((c, k) => c !== "." && px(g, 269 + i * 16 + k, 112 - bird.length + j, 1, 1, c === "O" ? "#b9bfc4" : "#4d545c")));
}

const shadow = (g: G, x: number, y: number, w: number) => {
  px(g, x + 1, y, w - 2, 3, "#00000040");
  px(g, x + 3, y + 3, w - 6, 1, "#00000028");
};
const table = (g: G, x: number, y: number, w: number, top = "#a06d3f") => {
  shadow(g, x, y + 17, w);
  px(g, x + 2, y + 6, 3, 13, "#4e301c");
  px(g, x + w - 5, y + 6, 3, 13, "#4e301c");
  px(g, x, y, w, 7, top);
  px(g, x, y, w, 1, "#c99a63");
  px(g, x, y + 7, w, 4, "#6b4428");
  px(g, x + w / 2 - 2, y + 8, 4, 1, "#d6b266");
};

/** Furniture, each with the line on the floor it stands on, so people can pass before and behind. */
export const PROPS: { y: number; draw: (g: G, t: number) => void }[] = [
  { y: 52, draw: (g) => {
    // the administrator's desk, green lamp and telephone
    table(g, 42, 33, 54, "#7a4a2c");
    px(g, 48, 25, 10, 3, "#2f6a48"); px(g, 52, 28, 2, 5, "#b98d4a"); px(g, 49, 33, 8, 1, "#b98d4a");
    px(g, 74, 30, 12, 4, "#1d1b1a"); px(g, 76, 28, 8, 2, "#34302d");
    px(g, 62, 32, 9, 3, "#e8dcc0");
  } },
  { y: 50, draw: (g) => {
    px(g, 8, 22, 22, 28, "#59635e"); for (let y = 24; y < 48; y += 8) { px(g, 10, y, 18, 6, "#6d7872"); px(g, 17, y + 2, 4, 1, "#c9c2a8"); }
  } },
  { y: 66, draw: (g) => {
    // balcony rail and the beam under it
    for (let x = 2; x < 314; x += 10) px(g, x, 54, 2, 12, "#5a3820");
    px(g, 0, 52, 314, 3, "#a37347"); px(g, 0, 55, 314, 1, "#d6b26688");
    px(g, 0, 65, 316, 9, "#4a2f1d"); px(g, 0, 65, 316, 2, "#7a5232");
  } },
  { y: 142, draw: (g) => {
    shadow(g, 8, 139, 16);
    px(g, 11, 130, 10, 11, "#a0563a"); px(g, 10, 130, 12, 2, "#b86a48");
    for (const [x, y] of [[9, 120], [15, 116], [19, 122], [13, 124], [6, 125], [20, 127]]) { px(g, x, y, 6, 6, "#47693c"); px(g, x + 1, y, 3, 2, "#66894f"); }
  } },
  { y: 154, draw: (g) => {
    // the ledger on its lectern
    shadow(g, 290, 151, 22);
    px(g, 299, 138, 4, 15, "#4e301c"); px(g, 293, 151, 16, 3, "#4e301c");
    px(g, 291, 128, 20, 12, "#6b4428"); px(g, 293, 129, 8, 9, "#efe4c6"); px(g, 302, 129, 7, 9, "#e6d8b4");
    for (let y = 131; y < 137; y += 2) { px(g, 294, y, 6, 1, "#6a5c48"); px(g, 303, y, 5, 1, "#8e3b30"); }
  } },
  { y: 174, draw: (g) => {
    table(g, 64, 157, 36);
    // black enamel typewriter
    px(g, 74, 147, 16, 8, "#e9e0c8"); px(g, 76, 149, 11, 1, "#6a5c48"); px(g, 76, 151, 9, 1, "#6a5c48");
    px(g, 71, 154, 22, 4, "#2b2a2c"); px(g, 73, 157, 18, 5, "#1b1a1c"); px(g, 70, 153, 3, 2, "#c9c2b0"); px(g, 91, 153, 3, 2, "#c9c2b0");
    for (let x = 75; x < 89; x += 3) { px(g, x, 159, 2, 1, "#ddd5c0"); px(g, x + 1, 161, 2, 1, "#ddd5c0"); }
  } },
  { y: 174.1, draw: (g) => {
    table(g, 122, 157, 36);
    px(g, 128, 148, 22, 14, "#f1e9d4"); px(g, 128, 161, 22, 1, "#b9ae92");
    px(g, 132, 156, 4, 1, "#5a5a58"); px(g, 135, 153, 5, 1, "#5a5a58"); px(g, 139, 155, 6, 1, "#5a5a58");
    px(g, 151, 150, 2, 10, "#d8a32c"); px(g, 151, 160, 2, 2, "#3a2a1c"); px(g, 124, 151, 3, 5, "#b5625a");
  } },
  { y: 174.2, draw: (g) => {
    table(g, 182, 157, 34);
    px(g, 186, 142, 26, 19, "#5a3018"); px(g, 188, 144, 22, 15, "#d9c59a"); px(g, 186, 149, 26, 1, "#5a3018");
    for (let i = 0; i < 6; i++) { const x = 189 + i * 4; px(g, x, 144, 1, 15, "#8d7a5c"); px(g, x - 1, 145 + (i % 3), 3, 2, "#7c2f24"); px(g, x - 1, 153 + ((i * 2) % 4), 3, 2, "#2c1a10"); px(g, x - 1, 156, 3, 2, "#2c1a10"); }
  } },
  { y: 174.3, draw: (g) => {
    table(g, 240, 157, 34);
    px(g, 245, 148, 24, 14, "#5a3018");
    for (let a = 0; a < 8; a++) for (let b = 0; b < 4; b++) px(g, 249 + a * 2, 151 + b * 2, 2, 2, (a + b) % 2 ? "#6f4a2a" : "#e6d2a4");
    for (const [x, y, c] of [[250, 147, "#f2ead6"], [256, 150, "#f2ead6"], [262, 146, "#241a16"], [258, 155, "#241a16"]] as const) { px(g, x, y + 2, 2, 5, c); px(g, x - 1, y + 6, 4, 2, c); }
  } },
  ...[8, 306].map((x, i) => ({ y: 218 + i * 0.1, draw: (g: G) => {
    // a lender's own desk: telephone, lamp and papers
    table(g, x, 200, 46);
    px(g, x + 5, 196, 11, 5, i ? "#5a1f1c" : "#1d1b1a"); px(g, x + 6, 194, 9, 2, "#3b3734"); px(g, x + 8, 198, 4, 2, "#c9c2b0");
    px(g, x + 36, 188, 8, 3, i ? "#2f6a48" : "#b07a22"); px(g, x + 39, 191, 2, 9, "#b98d4a");
    px(g, x + 21, 199, 10, 3, "#efe4c6"); px(g, x + 22, 198, 10, 1, "#d9cdaa");
  } })),
  { y: 230, draw: (g) => {
    // Brother Khalid's own desk: lamp, open notebook and his study pile
    table(g, 62, 213, 46);
    px(g, 66, 201, 8, 3, "#2f6a48"); px(g, 69, 204, 2, 9, "#b98d4a"); px(g, 66, 212, 8, 1, "#b98d4a");
    px(g, 78, 210, 8, 4, "#efe4c6"); px(g, 87, 210, 7, 4, "#e6d8b4"); px(g, 79, 211, 6, 1, "#6a5c48"); px(g, 88, 211, 5, 1, "#6a5c48");
    ["#6e2a26", "#254b3c", "#22385a", "#8a6a3c"].forEach((c, n) => px(g, 96 + (n % 2), 211 - n * 3, 10, 3, c));
  } },
  { y: 238, draw: (g) => {
    // the counter: walnut with a marble top, bell, telephone and till
    shadow(g, 118, 237, 124);
    px(g, 120, 220, 120, 18, "#5f3b23");
    for (let x = 126; x < 234; x += 22) { px(g, x, 225, 18, 10, "#734a2d"); px(g, x, 225, 18, 1, "#946641"); px(g, x, 234, 18, 1, "#3f2615"); }
    px(g, 117, 214, 126, 7, "#d9d2c2"); px(g, 117, 214, 126, 1, "#f2eee4"); px(g, 117, 220, 126, 1, "#8f887a");
    for (let i = 0; i < 20; i++) px(g, 120 + noise(i, 4) * 118, 215 + noise(i, 5) * 4, 3, 1, "#b7b0a2");
    px(g, 128, 210, 8, 5, "#c9a152"); px(g, 131, 208, 2, 2, "#e8c97a");
    px(g, 219, 208, 14, 7, "#181615"); px(g, 217, 206, 18, 3, "#2e2a28"); px(g, 224, 210, 4, 3, "#c9c2b0");
    px(g, 148, 209, 12, 6, "#6e4a2a"); px(g, 150, 210, 8, 1, "#d6b266");
  } },
  { y: 262, draw: (g) => {
    // the bench by the window
    shadow(g, 270, 260, 46);
    px(g, 272, 246, 42, 3, "#8a5d36"); px(g, 272, 251, 42, 4, "#a06d3f"); px(g, 274, 255, 3, 7, "#4e301c"); px(g, 309, 255, 3, 7, "#4e301c"); px(g, 274, 246, 2, 6, "#4e301c"); px(g, 310, 246, 2, 6, "#4e301c");
  } },
];

/** The street door, the hanging lamps, evening, and trouble when it comes. */
export function lights(g: G, hour: number, time: number, emergency: "fire" | "raid" | "legal" | null, grow: number) {
  // street door
  px(g, 0, 214, 6, 50, "#4a2f1d");
  px(g, 1, 218, 4, 22, hour > 0.82 ? "#32395c" : hour > 0.62 ? "#e8a862" : "#c6dde2");
  if (hour > 0.55) px(g, 0, 40, W, H - 40, `rgba(32,24,60,${Math.min(0.28, (hour - 0.55) * 0.6)})`);
  // lamps, with stepped pools of warm light
  for (const x of [72, 180, 290]) {
    px(g, x, 74, 1, 14, "#2a1d14");
    px(g, x - 6, 88, 13, 4, "#2f5a44");
    px(g, x - 4, 86, 9, 2, "#3d7257");
    px(g, x - 2, 92, 5, 2, "#ffe9ae");
    const a = (0.035 + Math.max(0, hour - 0.4) * 0.07).toFixed(3);
    for (const r of [44, 30, 17]) {
      g.fillStyle = `rgba(255,205,120,${a})`;
      for (let j = -r / 2; j <= r / 2; j += 2) {
        const half = Math.round(Math.sqrt(1 - (j / (r / 2)) ** 2) * r);
        g.fillRect(x - half, 160 + j, half * 2, 2);
      }
    }
  }
  if (emergency === "fire") {
    const size = 1 + grow * 2.2;
    for (let i = 0; i < 26 * size; i++) {
      const p = (time / 90 + i * 37) % 40;
      const x = 50 + noise(i, 1) * 26 * size - 8 * size, y = 250 - p * 0.55 * size + noise(i, 2) * 6;
      px(g, x, y, p < 14 ? 5 : p < 28 ? 3 : 2, p < 14 ? 5 : 3, p < 12 ? "#ffe28a" : p < 22 ? "#f08a2c" : p < 32 ? "#c23c1e" : "#4a444488");
    }
    px(g, 0, 40, W, H - 40, `rgba(255,110,30,${0.06 + (Math.floor(time / 160) % 2) * 0.04})`);
  } else if (emergency && Math.floor(time / 500) % 2) {
    px(g, 0, 214, 6, 50, emergency === "raid" ? "#b8322a" : "#d6a02c");
    px(g, 6, 216, 3, 46, emergency === "raid" ? "#b8322a66" : "#d6a02c66");
  }
}

/** The open book in someone's hands, a page turning now and then. */
export function heldBook(g: G, x: number, y: number, cover: string, time: number) {
  px(g, x, y, 14, 8, cover);
  px(g, x + 1, y - 1, 6, 8, "#f1e6c8");
  px(g, x + 7, y - 1, 6, 8, "#e3d4ae");
  px(g, x + 7, y, 1, 7, "#8a7a5a");
  for (let j = 1; j < 6; j += 2) {
    px(g, x + 2, y + j, 4, 1, "#6a5c48");
    px(g, x + 9, y + j, 3, 1, "#6a5c48");
  }
  const turn = Math.floor(time / 130) % 20;
  if (turn < 4) px(g, x + 11 - turn * 3, y - 3 + Math.abs(turn - 2), 2, 7, "#fff8e2");
}
