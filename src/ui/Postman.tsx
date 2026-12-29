import type { ReactNode } from "react";
import { translate, type Lang, type Pair } from "../game/i18n";
import { Btn, Window, Words, type PickFn } from "./kit";

/** A sheet handed to the Postman, and his reply once written. */
export type Letter = { id: number; q: string; a: Pair | null };

type Props = {
  lang: Lang;
  letters: Letter[];
  papers: { id: string; text: string }[];
  picked: string[];
  onPick: PickFn;
  onHand: (paperId: string) => void;
  onClose: () => void;
  children: ReactNode;
};

export default function Postman(p: Props) {
  const t = (k: string) => translate(p.lang, k);
  const busy = p.letters.some((l) => !l.a);
  return (
    <Window title={t("postman")} onClose={p.onClose} wide>
      <div className="scroll grow">
        <div className="station">
          <div className="center-text">
            <p>POSTman{p.lang === "zh" ? " 郵差" : ""}</p>
            <p className="role">{t("postmanRole")}</p>
            <p className="dim">{t("postmanHello")}</p>
          </div>
          {p.papers.length ? (
            p.papers.map((paper) => (
              <div className="card row" key={paper.id}>
                <span className="wrap">“{paper.text}”</span>
                <Btn silent disabled={busy} onClick={() => p.onHand(paper.id)}>{t("handIn")}</Btn>
              </div>
            ))
          ) : (
            <p className="card center-text">{t("givePaper")}</p>
          )}
          {[...p.letters].reverse().map((l) => (
            <article className="card" key={l.id}>
              <p className="letter-q">{l.q}</p>
              {l.a ? (
                <Words text={l.a[p.lang === "zh" ? 1 : 0]} id={`post${l.id}-${p.lang}`} picked={p.picked} onPick={p.onPick} />
              ) : (
                <p className="flying center-text" role="status">{t("writing")}...</p>
              )}
            </article>
          ))}
          {p.children}
        </div>
      </div>
    </Window>
  );
}
