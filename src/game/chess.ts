// A plain chess game: every legal move, including castling, en passant and
// promotion (to a queen), plus a small opponent for the POSTman to play with.
// Squares run 0..63 from a8. White pieces are upper case, black lower case.
export type Chess = { board: string; white: boolean; castle: string; ep: number; last: [number, number] | null };

export const newChess = (): Chess => ({ board: "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR", white: true, castle: "KQkq", ep: -1, last: null });

const isWhite = (p: string) => p !== "." && p === p.toUpperCase();
const mine = (p: string, white: boolean) => p !== "." && isWhite(p) === white;
const STEPS: Record<string, number[][]> = {
  n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
  k: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
};
STEPS.q = [...STEPS.b, ...STEPS.r];

function attacked(board: string, sq: number, byWhite: boolean) {
  const x = sq % 8, y = sq >> 3;
  const at = (dx: number, dy: number) => (x + dx < 0 || x + dx > 7 || y + dy < 0 || y + dy > 7 ? null : board[(y + dy) * 8 + x + dx]);
  const is = (p: string | null, kinds: string) => !!p && mine(p, byWhite) && kinds.includes(p.toLowerCase());
  const back = byWhite ? 1 : -1;
  if (is(at(-1, back), "p") || is(at(1, back), "p")) return true;
  if (STEPS.n.some(([a, b]) => is(at(a, b), "n")) || STEPS.k.some(([a, b]) => is(at(a, b), "k"))) return true;
  for (const [a, b] of STEPS.q) {
    const kinds = a && b ? "bq" : "rq";
    for (let i = 1; i < 8; i++) {
      const p = at(a * i, b * i);
      if (p === null) break;
      if (p === ".") continue;
      if (is(p, kinds)) return true;
      break;
    }
  }
  return false;
}

export const inCheck = (c: Chess, white = c.white) => attacked(c.board, c.board.indexOf(white ? "K" : "k"), !white);

function pseudo(c: Chess): [number, number][] {
  const out: [number, number][] = [];
  for (let from = 0; from < 64; from++) {
    const p = c.board[from];
    if (!mine(p, c.white)) continue;
    const x = from % 8, y = from >> 3, kind = p.toLowerCase();
    const push = (to: number) => out.push([from, to]);
    if (kind === "p") {
      const d = c.white ? -1 : 1;
      const one = from + d * 8;
      if (c.board[one] === ".") {
        push(one);
        if (y === (c.white ? 6 : 1) && c.board[one + d * 8] === ".") push(one + d * 8);
      }
      for (const dx of [-1, 1]) {
        if (x + dx < 0 || x + dx > 7) continue;
        const to = one + dx;
        if (mine(c.board[to], !c.white) || to === c.ep) push(to);
      }
      continue;
    }
    const slides = "brq".includes(kind);
    for (const [a, b] of STEPS[kind]) {
      for (let i = 1; i < 8; i++) {
        const nx = x + a * i, ny = y + b * i;
        if (nx < 0 || nx > 7 || ny < 0 || ny > 7) break;
        const to = ny * 8 + nx;
        if (mine(c.board[to], c.white)) break;
        push(to);
        if (c.board[to] !== "." || !slides) break;
      }
    }
    if (kind === "k" && from === (c.white ? 60 : 4) && !inCheck(c)) {
      const free = (...sq: number[]) => sq.every((s) => c.board[s] === ".");
      const safe = (s: number) => !attacked(c.board, s, !c.white);
      if (c.castle.includes(c.white ? "K" : "k") && free(from + 1, from + 2) && safe(from + 1)) push(from + 2);
      if (c.castle.includes(c.white ? "Q" : "q") && free(from - 1, from - 2, from - 3) && safe(from - 1)) push(from - 2);
    }
  }
  return out;
}

export function play(c: Chess, from: number, to: number): Chess {
  const b = c.board.split("");
  let p = b[from];
  const kind = p.toLowerCase();
  if (kind === "p" && to === c.ep) b[to + (c.white ? 8 : -8)] = ".";
  if (kind === "p" && (to < 8 || to > 55)) p = c.white ? "Q" : "q";
  b[to] = p;
  b[from] = ".";
  if (kind === "k" && Math.abs(to - from) === 2) {
    const rook = to > from ? from + 3 : from - 4;
    b[(from + to) / 2] = b[rook];
    b[rook] = ".";
  }
  let castle = c.castle;
  for (const [sq, lost] of [[60, "KQ"], [4, "kq"], [63, "K"], [56, "Q"], [7, "k"], [0, "q"]] as const)
    if (from === sq || to === sq) castle = [...castle].filter((r) => !lost.includes(r)).join("");
  return { board: b.join(""), white: !c.white, castle, ep: kind === "p" && Math.abs(to - from) === 16 ? (from + to) / 2 : -1, last: [from, to] };
}

export const legal = (c: Chess) => pseudo(c).filter(([f, t]) => !inCheck(play(c, f, t), c.white));

const WORTH: Record<string, number> = { p: 100, n: 310, b: 320, r: 500, q: 900, k: 0 };
/** Material and a liking for the centre, seen by the side to move. */
function score(c: Chess) {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const p = c.board[i];
    if (p === ".") continue;
    const k = p.toLowerCase();
    const centre = k === "k" || k === "r" ? 0 : 6 - Math.abs(3.5 - (i % 8)) - Math.abs(3.5 - (i >> 3));
    n += (isWhite(p) === c.white ? 1 : -1) * (WORTH[k] + centre * 4);
  }
  return n;
}

function search(c: Chess, depth: number, a: number, b: number): number {
  if (!depth) return score(c);
  const moves = legal(c).sort((m, n) => (WORTH[c.board[n[1]]?.toLowerCase()] ?? 0) - (WORTH[c.board[m[1]]?.toLowerCase()] ?? 0));
  if (!moves.length) return inCheck(c) ? -100000 - depth : 0;
  for (const [f, t] of moves) {
    const v = -search(play(c, f, t), depth - 1, -b, -a);
    if (v >= b) return b;
    if (v > a) a = v;
  }
  return a;
}

export function bestMove(c: Chess): [number, number] | null {
  let best: [number, number] | null = null;
  let top = -Infinity;
  for (const [f, t] of legal(c)) {
    const v = -search(play(c, f, t), 2, -Infinity, Infinity) + Math.random() * 8;
    if (v > top) { top = v; best = [f, t]; }
  }
  return best;
}
