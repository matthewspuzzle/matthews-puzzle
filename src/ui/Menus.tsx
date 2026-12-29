// Wiki and Setup, shared by the title screen and the levels.
import { useState } from "react";
import data from "../game/original.json";
import { spriteName, translate, type Lang } from "../game/i18n";
import { sfx } from "../game/audio";
import type { Settings } from "../game/settings";
import { SPRITES } from "./Executor";
import { Art, Btn, Slider, Window } from "./kit";

type Page = { tab?: string; heading?: string; body: string[]; sprites?: boolean };
const icons = data.icons as Record<string, string[]>;

function pages(lang: Lang): Page[] {
  const zh = lang === "zh";
  const original = (data.wiki as unknown as Record<Lang, Page[]>)[lang];
  // pages of the original guide: story, controls, script, pigeons, books, sprites, memory, credits
  const tabs = zh ? ["故事", "操作", "腳本", "信鴿", "書本", "精靈", "記憶", "關於"] : ["STORY", "CONTROLS", "SCRIPT", "PIGEONS", "BOOKS", "SPRITES", "MEMORY", "CREDITS"];
  const list = original.map((pg, i) => ({ ...pg, tab: tabs[i] }));
  list[3] = {
    tab: tabs[3],
    body: zh
      ? ["每一關有 2 隻詢問信鴿。", "信鴿只帶打字紙：先在打字機寫下問題（前 50 個字元），取走紙張，再交給信鴿。", "信鴿回來後停在你肩上。點牠或信鴿按鈕即可閱讀。", "點答案中的詞，再按「記住」。", "不傳評斷宗教、種族或社會議題的問題。"]
      : ["Each level gives you 2 Query Pigeons.", "Pigeons only carry typed paper. Type your question on a typewriter (first 50 characters are read), take the paper, then give it to a pigeon.", "A pigeon lands on your shoulder when it is back. Tap it, or the pigeon button, to read.", "Tap a word of the answer, then REMEMBER.", "Pigeons will not carry questions that judge religion, race or social matters."],
  };
  list.splice(3, 0, {
    tab: zh ? "桌子" : "DESKS",
    body: zh
      ? ["每一關都有打字機和畫桌。走向它（撞上去）就能使用。", "打字機是唯一能寫下想法的地方。點紙上的詞，再按「記住」。", "畫桌可以畫任何東西。", "兩者的紙都能取走、放進物品欄、丟下再撿起。", "詞語規則：每個詞單獨撿起；帶單位的數量算兩個詞（15.24 和 cm）。", "在知識之書裡，標記兩個數字後按「翻到標記處」。"]
      : ["Every level has a typewriter and a drawing desk. Walk into one to use it.", "The typewriter is the only place you can write thoughts. Tap a word on the paper, then REMEMBER.", "At the drawing desk you may draw anything at all.", "Paper from either can be taken, kept in your inventory, dropped and picked up again.", "Words are picked up one at a time. A quantity with a unit is two words: 15.24 and cm.", "In a Knowledge Book, mark two numbers and press TURN TO MARKED."],
  });
  return list;
}

export function Wiki({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const [tab, setTab] = useState(0);
  const list = pages(lang);
  const page = list[tab];
  const desc = (data.desc as Record<Lang, Record<string, string>>)[lang];
  return (
    <Window title={translate(lang, "wiki")} onClose={onClose} wide>
      <div className="tabs">
        {list.map((pg, i) => (
          <Btn silent key={i} on={tab === i} onClick={() => { sfx.tab(); setTab(i); }}>{pg.tab}</Btn>
        ))}
      </div>
      <div className="scroll grow" key={tab}>
        <div className="stack-list">
          {page.body.map((line) => <p key={line}>{line}</p>)}
          {page.sprites &&
            SPRITES.map((s) => (
              <article key={s} className="card">
                <h4 className="row start"><Art rows={icons[s]} />{spriteName(lang, s)}</h4>
                <p>{desc[s]}</p>
              </article>
            ))}
        </div>
      </div>
    </Window>
  );
}

export function Setup({ settings, onChange, onClose }: { settings: Settings; onChange: (s: Partial<Settings>) => void; onClose: () => void }) {
  const lang = settings.lang;
  const t = (k: string) => translate(lang, k);
  const toggle = (label: string, value: boolean, set: (v: boolean) => void) => (
    <div className="row">
      <span>{label}</span>
      <Btn silent role="switch" aria-checked={value} onClick={() => { (value ? sfx.down : sfx.up)(); set(!value); }}>
        {value ? `[■] ${t("on")}` : `[ ] ${t("off")}`}
      </Btn>
    </div>
  );
  const stepper = (label: string, value: number, set: (v: number) => void) => (
    <div className="row">
      <span>{label}</span>
      <span className="row">
        <Btn silent mini disabled={value <= 1} onClick={() => { sfx.down(); set(value - 1); }}>-</Btn>
        <output>{value}</output>
        <Btn silent mini disabled={value >= 3} onClick={() => { sfx.up(); set(value + 1); }}>+</Btn>
      </span>
    </div>
  );
  return (
    <Window title={t("setup")} onClose={onClose}>
      <div className="scroll grow">
        <div className="stack-list">
          {toggle(t("sound"), settings.sound, (sound) => onChange({ sound }))}
          <div className="row"><span>{t("volume")}</span><Slider label={t("volume")} value={settings.volume} onChange={(volume) => onChange({ volume })} /></div>
          {toggle(t("music"), settings.music, (music) => onChange({ music }))}
          <div className="row"><span>{t("musicVolume")}</span><Slider label={t("musicVolume")} value={settings.musicVolume} onChange={(musicVolume) => onChange({ musicVolume })} /></div>
          {stepper(t("walkSpeed"), settings.walk, (walk) => onChange({ walk }))}
          {stepper(t("thinkSpeed"), settings.think, (think) => onChange({ think }))}
          {toggle(t("invert"), settings.invert, (invert) => onChange({ invert }))}
          <div className="row">
            <span>{t("language")}</span>
            <span className="row">
              <Btn on={lang === "en"} onClick={() => onChange({ lang: "en" })}>English</Btn>
              <Btn on={lang === "zh"} onClick={() => onChange({ lang: "zh" })}>繁體中文</Btn>
            </span>
          </div>
        </div>
      </div>
    </Window>
  );
}
