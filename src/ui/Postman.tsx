import type { ReactNode } from "react";
import { translate, type Lang, type Pair } from "../game/i18n";
import type { Look } from "../game/cosmetics";
import PostmanScene from "./scenes/PostmanScene";
import { Btn, Window, Words, type PickFn } from "./kit";
import { U } from "./Units";

/** A sheet handed to the Postman, and his reply once written. */
export type Letter = { id: number; q: string; a: Pair | null };

type Props = {
  lang: Lang;
  look: Look;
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
  const [latest, ...older] = [...p.letters].reverse();
  const letter = (l: Letter) => (
    <>
      <p className="letter-q"><U text={l.q} /></p>
      {l.a ? (
        <Words text={l.a[p.lang === "zh" ? 1 : 0]} id={`post${l.id}-${p.lang}`} picked={p.picked} onPick={p.onPick} />
      ) : (
        <p className="flying center-text" role="status">{t("writing")}...</p>
      )}
    </>
  );
  return (
    <Window title={t("postman")} onClose={p.onClose} wide station className="post-window">
      {/* he stays put; only the conversation scrolls */}
        <div className="post-desk">
          <div className="station post-man">
          <div className="encounter">
            <PostmanScene mood={busy ? "writing" : latest ? "done" : "idle"} look={p.look} label={`POSTman${p.lang === "zh" ? " 郵差" : ""}`} />
            <div className="nameplate center-text">
              <p>POSTman{p.lang === "zh" ? " 郵差" : ""}</p>
              <p className="role">{t("postmanRole")}</p>
            </div>
          </div>
          </div>
          <div className="post-talk scroll">
          <div className="station">
          {/* what he has to say, in his own speech bubble */}
          {latest ? (
            <article className="card bubble">{letter(latest)}</article>
          ) : (
            <p className="card bubble center-text">{t("postmanHello")}</p>
          )}
          {p.papers.length ? (
            p.papers.map((paper) => (
              <div className="card row sheet" key={paper.id}>
                <span className="wrap"><U text={`“${paper.text}”`} /></span>
                <Btn silent disabled={busy} onClick={() => p.onHand(paper.id)}>{t("handIn")}</Btn>
              </div>
            ))
          ) : (
            <p className="card center-text">{t("givePaper")}</p>
          )}
          {older.map((l) => (
            <article className="card" key={l.id}>{letter(l)}</article>
          ))}
          {p.children}
          </div>
          </div>
        </div>
    </Window>
  );
}
