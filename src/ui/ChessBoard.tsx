// The chess board in the corner. Play Ms. Lang, or both sides yourself.
import { useEffect, useState } from "react";
import { bestMove, inCheck, legal, newChess, play, type Chess } from "../game/chess";
import type { Lang } from "../game/i18n";
import { sfx } from "../game/audio";
import { Art, Btn, Window, cx } from "./kit";

const PIECE: Record<string, string[]> = {
  p: ["..........", "....XX....", "...XXXX...", "...XXXX...", "....XX....", "...XXXX...", "...XXXX...", "..XXXXXX..", ".XXXXXXXX.", ".........."],
  r: ["..........", ".XX.XX.XX.", ".XXXXXXXX.", "..XXXXXX..", "...XXXX...", "...XXXX...", "...XXXX...", "..XXXXXX..", ".XXXXXXXX.", ".........."],
  n: ["..........", "...XXX....", "..XXXXXX..", ".XX.XXXX..", ".XXXXXXXX.", ".XX..XXXX.", "....XXXX..", "...XXXXX..", ".XXXXXXXX.", ".........."],
  b: ["....XX....", "...XXXX...", "..XXX.XX..", "..XX.XXX..", "..XXXXXX..", "...XXXX...", "....XX....", "..XXXXXX..", ".XXXXXXXX.", ".........."],
  q: ["..........", "X...XX...X", "XX..XX..XX", ".XX.XX.XX.", ".XXXXXXXX.", "..XXXXXX..", "...XXXX...", "..XXXXXX..", ".XXXXXXXX.", ".........."],
  k: ["....XX....", "..XXXXXX..", "....XX....", ".XX.XX.XX.", "XXXXXXXXXX", "XXXXXXXXXX", ".XXXXXXXX.", "..XXXXXX..", ".XXXXXXXX.", ".........."],
};

type Props = { lang: Lang; game: Chess | null; solo: boolean; onChange: (c: Chess) => void; onClose: () => void };

export default function ChessBoard(p: Props) {
  const tr = (en: string, zh: string) => (p.lang === "zh" ? zh : en);
  const game = p.game ?? newChess();
  const [from, setFrom] = useState<number | null>(null);
  // a proctored shift has no opponent: you move both sides
  const [both, setBoth] = useState(p.solo);
  const moves = legal(game);
  const check = inCheck(game);
  const thinking = !both && !game.white && moves.length > 0;

  useEffect(() => {
    if (!thinking) return;
    const t = window.setTimeout(() => {
      const m = bestMove(game);
      if (m) { sfx.drop(); p.onChange(play(game, ...m)); }
    }, 450);
    return () => window.clearTimeout(t);
  }, [thinking, game.board]);

  const press = (sq: number) => {
    if (thinking) return;
    const to = moves.find(([f, t]) => f === from && t === sq);
    if (to) {
      sfx.drop();
      setFrom(null);
      p.onChange(play(game, ...to));
    } else {
      sfx.click();
      setFrom(moves.some(([f]) => f === sq) ? sq : null);
    }
  };

  const status = !moves.length
    ? check ? (game.white ? tr("Checkmate. Black wins.", "將死。黑方勝。") : tr("Checkmate. White wins.", "將死。白方勝。")) : tr("Stalemate.", "逼和。")
    : thinking ? tr("Ms. Lang is thinking...", "郎女士正在思考……")
    : `${game.white ? tr("White to move.", "白方走棋。") : tr("Black to move.", "黑方走棋。")}${check ? ` ${tr("Check!", "將軍！")}` : ""}`;

  return (
    <Window title={tr("CHESS BOARD", "西洋棋盤")} onClose={p.onClose} station className="chess-window">
      <div className="scroll grow">
        <div className="station">
          <p className="center-text" role="status">{status}</p>
          <div className="chess">
            {[...game.board].map((piece, sq) => (
              <button
                type="button"
                key={sq}
                className={cx("sq", (sq + (sq >> 3)) % 2 ? "dark" : "light", from === sq && "from", game.last?.includes(sq) && "last", moves.some(([f, t]) => f === from && t === sq) && "can", piece !== "." && (piece === piece.toUpperCase() ? "white" : "black"))}
                aria-label={`${"abcdefgh"[sq % 8]}${8 - (sq >> 3)} ${piece === "." ? "" : piece}`}
                onClick={() => press(sq)}
              >
                {piece !== "." && <Art rows={PIECE[piece.toLowerCase()]} />}
              </button>
            ))}
          </div>
          <div className="row center">
            {!p.solo && <Btn on={!both} onClick={() => setBoth(false)}>{tr("VS MS. LANG", "對弈郎女士")}</Btn>}
            <Btn on={both} onClick={() => setBoth(true)}>{tr("BOTH SIDES", "雙手互弈")}</Btn>
            <Btn onClick={() => { setFrom(null); p.onChange(newChess()); }}>{tr("NEW BOARD", "重新擺棋")}</Btn>
          </div>
        </div>
      </div>
    </Window>
  );
}
