// Enlarging art without enlarging its pixels. Scale2x/Scale3x round the stair
// steps at one-pixel resolution, and a 1px dithered rim adds detail, so large
// art is built from the same pixel as the font.
export type Grid = { w: number; h: number; d: Uint32Array };

function scale(g: Grid, n: 2 | 3): Grid {
  const { w, h, d } = g;
  const out = new Uint32Array(w * h * n * n);
  const at = (x: number, y: number) => d[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1);
      const D = at(x - 1, y), E = at(x, y), F = at(x + 1, y);
      const G = at(x - 1, y + 1), H = at(x, y + 1), I = at(x + 1, y + 1);
      const c = new Array<number>(n * n).fill(E);
      if (B !== H && D !== F) {
        if (n === 2) {
          c[0] = D === B ? D : E; c[1] = B === F ? F : E;
          c[2] = D === H ? D : E; c[3] = H === F ? F : E;
        } else {
          c[0] = D === B ? D : E;
          c[1] = (D === B && E !== C) || (B === F && E !== A) ? B : E;
          c[2] = B === F ? F : E;
          c[3] = (D === B && E !== G) || (D === H && E !== A) ? D : E;
          c[5] = (B === F && E !== I) || (H === F && E !== C) ? F : E;
          c[6] = D === H ? D : E;
          c[7] = (D === H && E !== I) || (H === F && E !== G) ? H : E;
          c[8] = H === F ? F : E;
        }
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[(y * n + j) * w * n + x * n + i] = c[j * n + i];
    }
  return { w: w * n, h: h * n, d: out };
}

/** Enlarge by 2, 3, 4 or 6. */
export function enlarge(g: Grid, n: number): Grid {
  if (n === 2 || n === 3) return scale(g, n);
  if (n === 4) return scale(scale(g, 2), 2);
  if (n === 6) return scale(scale(g, 2), 3);
  return g;
}

/** A 1px checker along the lower and right inner edges of `lit`, in `shadow`. */
export function shade(g: Grid, lit: number, shadow: number, depth = 2): Grid {
  const { w, h, d } = g;
  const out = d.slice();
  const is = (x: number, y: number) => x < w && y < h && d[y * w + x] === lit;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (d[y * w + x] !== lit || (x + y) % 2) continue;
      for (let k = 1; k <= depth; k++)
        if (!is(x + k, y) || !is(x, y + k)) { out[y * w + x] = shadow; break; }
    }
  return { w, h, d: out };
}

/** A one-colour grid from rows of art; 'X' and 'O' are ink. */
export function fromRows(rows: string[]): Grid {
  const w = rows[0].length;
  const d = new Uint32Array(w * rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => (d[y * w + x] = c === "X" || c === "O" ? 1 : 0)));
  return { w, h: rows.length, d };
}

export function toPath({ w, d }: Grid) {
  let path = "";
  for (let i = 0; i < d.length; i++) if (d[i]) path += `M${i % w} ${Math.floor(i / w)}h1v1h-1z`;
  return path;
}

/** Packed colours as a canvas, ready to be drawn 1:1. */
export function toCanvas(g: Grid) {
  const c = document.createElement("canvas");
  c.width = g.w;
  c.height = g.h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(g.w, g.h);
  new Uint32Array(img.data.buffer).set(g.d);
  ctx.putImageData(img, 0, 0);
  return c;
}

export const fromCanvas = (c: HTMLCanvasElement): Grid => ({ w: c.width, h: c.height, d: new Uint32Array(c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.buffer.slice(0)) });

/** Opaque colour, as canvas pixel data stores it on little-endian machines. */
export const rgb = (hex: number) => (0xff000000 | ((hex & 0xff) << 16) | (hex & 0xff00) | (hex >>> 16)) >>> 0;
