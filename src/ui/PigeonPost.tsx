import { useState, type ReactNode } from "react";
import { translate, type Key, type Lang } from "../game/i18n";
import { PIGEONS_PER_LEVEL, QUERY_LIMIT, type Pigeon } from "../game/pigeon";
import { PIGEON } from "../game/world";
import { Art, Btn, Scroll, cx } from "./pixel";

/** An answer such as "0.5 m" can be remembered as the number or the unit. */
const pieces = (answer: string) => /^([≈~]?-?\d[\d.,]*)\s+(\S{1,8})$/.exec(answer)?.slice(1) ?? [answer];

export const birdRows = (frame: number) => PIGEON[frame].map((r) => r.replace(/O/g, "X"));

interface Props {
  lang: Lang;
  pigeons: Pigeon[];
  picked: string | null;
  onSend: (query: string) => void;
  onPick: (id: string, text: string) => void;
  children: ReactNode;
}

export function PigeonPost({ lang, pigeons, picked, onSend, onPick, children }: Props) {
  const t = (k: Key) => translate(lang, k);
  const [query, setQuery] = useState("");
  const left = PIGEONS_PER_LEVEL - pigeons.length;
  const length = Array.from(query).length;

  return (
    <>
      <Scroll className="grow">
        <div className="pad-box">
          <div className="perch" aria-label={`${t("pigeonShort")} ${left}/${PIGEONS_PER_LEVEL}`}>
            {Array.from({ length: PIGEONS_PER_LEVEL }, (_, i) => (
              <span key={i} className={cx("perch-spot", i >= left && "gone")}>
                {i < left && <Art rows={birdRows(0)} n={2} />}
              </span>
            ))}
          </div>

          {left > 0 && (
            <form
              className="ask"
              onSubmit={(e) => {
                e.preventDefault();
                const q = Array.from(query.trim()).slice(0, QUERY_LIMIT).join("");
                if (!q) return;
                setQuery("");
                onSend(q);
              }}
            >
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={QUERY_LIMIT}
                aria-label={t("question")}
                autoComplete="off"
                enterKeyHint="send"
                autoFocus={window.matchMedia("(pointer: fine)").matches}
              />
              <span className="count">{length}/{QUERY_LIMIT}</span>
              <button type="submit" className="px-btn" disabled={!query.trim()}>
                <span className="px-face">{t("send")}</span>
              </button>
            </form>
          )}

          {pigeons.map((p) => (
            <article className="letter" key={p.id}>
              <p className="letter-q">{p.q}</p>
              {p.status === "out" ? (
                <p className="flying" role="status">
                  <span className="flap-a"><Art rows={birdRows(1)} n={2} /></span>
                  <span className="flap-b"><Art rows={birdRows(2)} n={2} /></span>
                  <span>{t("flying")}</span>
                </p>
              ) : (
                <div className="letter-a">
                  {pieces(p.a).map((text, i) => {
                    const id = `pigeon:${p.id}:${i}`;
                    return (
                      <Btn key={id} on={picked === id} onClick={() => onPick(id, text)}>
                        {text}
                      </Btn>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
      </Scroll>
      <div className="letter-recall">{children}</div>
    </>
  );
}
