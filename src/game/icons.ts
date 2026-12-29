// 12 x 12 pixel icons. "X" is ink.
import type { Op } from "./math";
import type { ModuleName } from "./modules";

export const SPRITE_ART: Record<ModuleName, string[]> = {
  Mover: ["....XX......", "....XX......", "...XXXX.....", "..X.XX.X....", "....XX......", "....XX......", "...X..X.....", "...X...X....", "..X....X....", ".XX....XX...", "............", "XXXXXXXXXXXX"],
  Feeler: ["....X.X.....", "..X.X.X.....", "..X.X.X.X...", "..X.X.X.X...", "..X.X.X.X...", "..XXXXXXX...", "X.XXXXXXX...", "XXXXXXXXX...", ".XXXXXXXX...", "..XXXXXXX...", "...XXXXX....", "...XXXXX...."],
  Looker: ["............", "............", "....XXXX....", "..XX....XX..", ".X...XX...X.", "X...XXXX...X", "X...XXXX...X", ".X...XX...X.", "..XX....XX..", "....XXXX....", "............", "............"],
  Rememberer: [".XXXXXXXXXX.", ".X........X.", ".X..XXXX..X.", ".X..XXXX..X.", ".X..XXXX..X.", ".X..XXXX..X.", ".X..XXXX..X.", ".X..X..X..X.", ".X........X.", ".X........X.", ".XXXXXXXXXX.", "............"],
  Retriever: [".....XX.....", "....XXXX....", "...XXXXXX...", "..XXXXXXXX..", ".....XX.....", ".....XX.....", ".....XX.....", "X....XX....X", "X..........X", "X..........X", "XXXXXXXXXXXX", "............"],
  Forgetter: ["....XXXX....", "XXXXXXXXXXXX", "............", ".XXXXXXXXXX.", ".X..X..X..X.", ".X..X..X..X.", ".X..X..X..X.", ".X..X..X..X.", ".X..X..X..X.", ".X..X..X..X.", ".XXXXXXXXXX.", "............"],
  Adder: ["............", ".....XX.....", ".....XX.....", ".....XX.....", ".....XX.....", ".XXXXXXXXXX.", ".XXXXXXXXXX.", ".....XX.....", ".....XX.....", ".....XX.....", ".....XX.....", "............"],
  Subtractor: ["............", "............", "............", "............", "............", ".XXXXXXXXXX.", ".XXXXXXXXXX.", "............", "............", "............", "............", "............"],
  Multiplier: ["............", ".XX......XX.", ".XXX....XXX.", "..XXX..XXX..", "...XXXXXX...", "....XXXX....", "....XXXX....", "...XXXXXX...", "..XXX..XXX..", ".XXX....XXX.", ".XX......XX.", "............"],
  Divider: ["............", ".....XX.....", ".....XX.....", "............", "............", ".XXXXXXXXXX.", ".XXXXXXXXXX.", "............", "............", ".....XX.....", ".....XX.....", "............"],
  Answerer: [".XXXXXXXXXX.", "X..........X", "X..........X", "X.XX.XX.XX.X", "X.XX.XX.XX.X", "X..........X", "X..........X", ".XXXXXXXXXX.", "...XX.......", "..XX........", ".XX.........", "............"],
  Knocker: ["............", "...XXXXXX...", "..X.X.X.XX..", "..X.X.X.X.X.", "..XXXXXXXXX.", "..XXXXXXXXX.", "XXXXXXXXXXX.", "X..XXXXXXX..", "XXXXXXXXX...", "...XXXXX....", "...XXXXX....", "...XXXXX...."],
  Kicker: ["..XXXX......", "..XXXX......", "..XXXX......", "..XXXX......", "..XXXX...X..", "..XXXX......", "..XXXXX...X.", "..XXXXXXX...", "..XXXXXXXXX.", "..XXXXXXXXX.", "..XXXXXXXXX.", "............"],
};

export const OP_MARK: Record<Op, string[]> = {
  add: ["..X..", "..X..", "XXXXX", "..X..", "..X.."],
  sub: [".....", ".....", "XXXXX", ".....", "....."],
  mul: ["X...X", ".X.X.", "..X..", ".X.X.", "X...X"],
  div: ["..X..", ".....", "XXXXX", ".....", "..X.."],
};

/** A closed book with its operation on the cover. */
export const bookArt = (op: Op) => {
  const rows = [".XXXXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XX.XXXXXXXX.", "XXXXXXXXXXX.", "X..........X", ".XXXXXXXXXX."];
  return rows.map((r, y) =>
    [...r].map((c, x) => (OP_MARK[op][y - 2]?.[x - 5] === "X" ? "." : c)).join(""),
  );
};
