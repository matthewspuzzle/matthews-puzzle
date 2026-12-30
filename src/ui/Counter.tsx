// A customer at the counter. You deal with them as you once dealt with the
// POSTman: read what they say, and hand them a sheet.
import type { ReactNode } from "react";
import type { Lang } from "../game/i18n";
import { character } from "../pixel/sprites";
import type { Customer, Outcome, Sheet } from "../game/shop";
import { FARE, type Flight } from "../game/pigeon";
import Stage, { dither, px, type G } from "./scenes/Stage";
import { Bitmap } from "./Drawer";
import { Btn, Window, Words, type PickFn } from "./kit";
import { U } from "./Units";

function Portrait({ c, label }: { c: Customer; label: string }) {
  const draw = (g: G, t: number) => {
    px(g, 0, 0, 120, 84, "#1b1041");
    dither(g, 0, 0, 120, 30, "#2a1a5e");
    // the street through the doorway
    px(g, 8, 8, 24, 40, "#05030f");
    for (let i = 0; i < 9; i++) px(g, 11 + (i % 3) * 7, 14 + Math.floor(i / 3) * 9, 3, 4, i % 2 ? "#ffe45e" : "#35f0ff");
    px(g, 88, 14, 24, 2, "#ff4fd8");
    px(g, 92, 18, 16, 2, "#35f0ff");
    g.drawImage(character(c.look, "down", 0, Math.floor(t / 600) % 2, 3), 24, 2);
    if (c.kind === "grey") dither(g, 36, 48, 48, 28, "#6d7085");
    px(g, 0, 68, 120, 4, "#ff4fd8");
    px(g, 0, 72, 120, 12, "#3a1c6b");
  };
  return <Stage w={120} h={84} draw={draw} label={label} />;
}

type Props = {
  lang: Lang;
  customer: Customer | null;
  outcome: Outcome | null;
  sheets: Sheet[];
  picked: string[];
  marked: string;
  money: number;
  pigeons: boolean;
  keeper: boolean;
  hint: string | null;
  onPick: PickFn;
  onHand: (sheet: Sheet) => void;
  onSay: () => void;
  onRefuse: () => void;
  onPigeon: (flight: Flight) => void;
  onNext: () => void;
  onClose: () => void;
  children: ReactNode;
};

export default function Counter(p: Props) {
  const i = p.lang === "zh" ? 1 : 0;
  const tr = (en: string, zh: string) => (i ? zh : en);
  const c = p.customer;
  const name = c ? c.name[i] : tr("THE COUNTER", "櫃台");
  const fare = (f: Flight) => (p.keeper ? Math.ceil(FARE[f] / 2) : FARE[f]);
  return (
    <Window title={tr("THE COUNTER", "櫃台")} onClose={p.onClose} wide station className="post-window">
      <div className="post-desk">
        <div className="station post-man">
          {c && !p.outcome && (
            <div className="encounter">
              <Portrait c={c} label={name} />
              <div className="nameplate center-text">
                <p>{name}</p>
                <p className="role"><U text={`${tr("OFFERS", "出價")} N$ ${c.q.price}`} /></p>
              </div>
            </div>
          )}
        </div>
        <div className="post-talk scroll">
          <div className="station">
            {p.outcome ? (
              <>
                <article className={`card bubble center-text verdict ${p.outcome.good ? "good" : "bad"}`} role="status">
                  <p><U text={p.outcome.line[i]} /></p>
                  {p.outcome.earned > 0 && <p><U text={`+ N$ ${p.outcome.earned}`} /></p>}
                </article>
                <div className="row center">
                  <Btn big autoFocus onClick={p.onNext}>{tr("CARRY ON", "繼續")}</Btn>
                </div>
              </>
            ) : !c ? (
              <p className="card bubble center-text">{tr("Nobody is waiting just now.", "現在沒有人在排隊。")}</p>
            ) : (
              <>
                <article className="card bubble">
                  <Words prose text={c.preamble[i]} id={`hello${c.id}-${i}`} picked={p.picked} onPick={p.onPick} />
                  <Words text={c.q.text[i]} id={`ask${c.id}-${i}`} picked={p.picked} onPick={p.onPick} />
                </article>
                {p.hint && <p className="card center-text">{tr("Archivist: try the ", "檔案員：查查")}{p.hint}</p>}
                {p.sheets.length ? (
                  p.sheets.map((s) => (
                    <div className="card row sheet" key={s.id}>
                      <span className="wrap">{s.pixels ? <Bitmap pixels={s.pixels} className="thumb" /> : <U text={`“${s.text}”`} />}</span>
                      <Btn silent onClick={() => p.onHand(s)}>{tr("HAND IN", "交給客人")}</Btn>
                    </div>
                  ))
                ) : (
                  <p className="card center-text">{c.q.draw ? tr("Make a sketch at the drawing desk first", "請先到繪圖桌畫一張") : tr("Bring a typed sheet, or answer from your memory", "請帶打字稿，或用記憶回答")}</p>
                )}
                <div className="row center">
                  <Btn silent disabled={!p.marked} onClick={p.onSay}><U text={p.marked ? `${tr("ANSWER", "回答")}: ${p.marked}` : tr("ANSWER WITH MARKED", "用標記的內容回答")} /></Btn>
                  <Btn silent onClick={p.onRefuse}>{tr("REFUSE", "拒絕")}</Btn>
                </div>
                {p.pigeons && (
                  <div className="row center">
                    {(["lender", "state"] as Flight[]).map((f) => (
                      <Btn key={f} silent disabled={p.money < fare(f)} onClick={() => p.onPigeon(f)}>
                        <U text={`${f === "lender" ? tr("ASK A LENDER", "問同行") : tr("ASK A CITY-STATE", "問外邦城")} N$ ${fare(f)}`} />
                      </Btn>
                    ))}
                  </div>
                )}
              </>
            )}
            {p.children}
          </div>
        </div>
      </div>
    </Window>
  );
}
