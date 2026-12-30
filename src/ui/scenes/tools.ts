// The desk's tools, 12×12, each with its working end at the lower left.
export const TOOL_ART: Record<"pencil" | "brush" | "line" | "box" | "fill" | "eraser", string[]> = {
  pencil: [".........XX.", "........XXXX", ".......X.XXX", "......XXX.X.", ".....XXXXX..", "....XXXXX...", "...XXXXX....", "..X.XXX.....", ".XX..X......", ".X..X.......", "XXXX........", "XX.........."],
  brush: ["..........XX", ".........XXX", "........XXX.", ".......XXX..", "......XXX...", "....X.XX....", "...XXX......", "..XXXXX.....", ".XXXXX......", "XXXXX.......", "XXXX........", "XX.........."],
  line: ["..........XX", ".........XXX", "........XXX.", ".......X.X..", "......XXX...", ".....X.X....", "....XXX.....", "...X.X......", "..XXX.......", ".X.X........", "XXX.........", "XX.........."],
  box: ["............", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "XX........XX", "XX........XX", "XX........XX", "XX........XX", "XX........XX", "XX........XX", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "............"],
  fill: [".....X......", "....X.X.....", "...X...X....", "..X.....X...", ".XXXXXXXXX..", "XXXXXXXXXXX.", "X.XXXXXXX.XX", "X..XXXXX..XX", "X...XXX...XX", "X....X.....X", "XX..........", "XX.........."],
  eraser: ["............", "......XXXXX.", ".....X...XXX", "....X...XXXX", "...X...XXXX.", "..XXXXXXXX..", ".XXXXXXXX...", "XXXXXXXX....", "XXXXXXX.....", "XXXXXX......", "XXXXX.......", "............"],
};
