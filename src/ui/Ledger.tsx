// The ledger: today's takings, the other Lenders, and who you employ.
import type { Lang } from "../game/i18n";
import { RIVALS, WORKERS, place, type WorkerId } from "../game/nadir";
import { rent, wages, type Shop } from "../game/shop";
import { Btn, Window } from "./kit";
import { U } from "./Units";

type Props = { lang: Lang; shop: Shop; onHire: (id: WorkerId) => void; onNext: () => void; onClose: () => void };

export default function Ledger({ lang, shop: s, onHire, onNext, onClose }: Props) {
  const i = lang === "zh" ? 1 : 0;
  const tr = (en: string, zh: string) => (i ? zh : en);
  const evening = s.phase === "evening";
  const line = (label: string, value: string) => (
    <div className="row" key={label}>
      <span>{label}</span>
      <span><U text={value} /></span>
    </div>
  );
  const standings = [{ name: tr("I'm Feeling Lucky", "好手氣"), rep: s.rep, mine: true }, ...RIVALS.map((id) => ({ name: place(id).name[i], rep: s.rivals[id], mine: false }))].sort((a, b) => b.rep - a.rep);
  return (
    <Window title={evening ? tr("CLOSING TIME", "打烊時間") : tr("LEDGER", "帳簿")} onClose={onClose} className="ledger-window">
      <div className="scroll grow">
        <div className="station">
          <div className="ledger-col">
          {evening && s.strikes >= 3 && <p className="card center-text">{tr("The proctor closed your shop early.", "監考員提早關了你的店。")}</p>}
          <article className="card">
            {line(tr("Takings today", "今日收入"), `N$ ${s.today.earned}`)}
            {line(tr("Answered right", "答對"), String(s.today.right))}
            {line(tr("Answered wrong", "答錯"), String(s.today.wrong))}
            {line(tr("Refused", "拒絕"), String(s.today.refused))}
            {line(tr("Left waiting", "沒等到"), String(s.today.lost))}
            {line(evening ? tr("Rent paid", "已付房租") : tr("Rent tonight", "今晚房租"), `N$ ${rent(s)}`)}
            {line(evening ? tr("Wages paid", "已付工錢") : tr("Wages tonight", "今晚工錢"), `N$ ${wages(s)}`)}
            {line(tr("In the till", "錢櫃"), `N$ ${s.money}`)}
          </article>
          {evening && s.news.map((n) => <p className="card center-text" key={n[0]}>{n[i]}</p>)}
          <h3 className="center-text">{tr("LENDERS OF NADIR", "納迪爾知識行排名")}</h3>
          <article className="card">
            {standings.map((r, n) => (
              <div className={r.mine ? "row mine" : "row"} key={r.name}>
                <span>{n + 1}. {r.name}</span>
                <span>{tr("name", "名望")} {r.rep}</span>
              </div>
            ))}
          </article>
          </div>
          <div className="ledger-col">
          <h3 className="center-text">{tr("HIRED HELP", "僱員")}</h3>
          <div className="hires">
          {WORKERS.filter((w) => s.mode === "easy" || !w.easyOnly).map((w) => {
            const has = s.workers.includes(w.id);
            return (
              <article className="card" key={w.id}>
                <p className="row"><span>{w.name[i]}</span><span><U text={`N$ ${w.wage} ${tr("a day", "／天")}`} /></span></p>
                <p>{w.does[i]}</p>
                <div className="row center">
                  <Btn on={has} disabled={!has && s.money < w.hire} onClick={() => onHire(w.id)}>
                    <U text={has ? tr("LET GO", "解僱") : `${tr("HIRE", "僱用")} N$ ${w.hire}`} />
                  </Btn>
                </div>
              </article>
            );
          })}
          </div>
          {evening && (
            <div className="row center">
              <Btn big autoFocus onClick={onNext}>{tr("NEXT DAY", "下一天")}</Btn>
            </div>
          )}
          </div>
        </div>
      </div>
    </Window>
  );
}
