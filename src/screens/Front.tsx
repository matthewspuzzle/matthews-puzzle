// Title and character customisation screens.
import { Sym } from "../ui/Units";
import { useEffect, useState } from "react";
import { SPLASH, nextSplash } from "../game/splash";
import { SKY_NAME, type Weather } from "../game/weather";
import Fit from "../ui/Fit";
import Backdrop from "../ui/Backdrop";
import Skyline from "../ui/Skyline";
import Flock from "../ui/Flock";
import PixelText from "../ui/PixelText";
import { translate, type Lang } from "../game/i18n";
import { playMusic, sfx } from "../game/audio";
import { localize } from "../game/locale";
import type { Mode } from "../game/shop";
import { nadirDate } from "../game/nadir";
import { WARDROBE, type Look, type Slot } from "../game/cosmetics";
import type { Dir } from "../game/render";
import { Btn, CharacterView, Icon } from "../ui/kit";

type TitleProps = {
  lang: Lang;
  look: Look;
  /** The shift to go back to, if there is one. */
  resume: Mode | null;
  weather: Weather | null;
  where: string;
  /** Coordinates of the weather place, for its skyline. */
  spot: { lat: number; lon: number } | null;
  negative: boolean;
  onResume: (mode: Mode) => void;
  onMingle: () => void;
  onNew: (mode: Mode) => void;
  onCustomize: () => void;
  onSetup: () => void;
  onCredits: () => void;
};

function SplashLine({ lang }: { lang: Lang }) {
  const [line, setLine] = useState(() => nextSplash());
  // a fresh timer after every change, so a tapped line gets its full turn
  useEffect(() => {
    const timer = window.setTimeout(() => setLine(nextSplash(line)), 7000);
    return () => window.clearTimeout(timer);
  }, [line]);
  return (
    <button type="button" className="splash-line" title={translate(lang, "splashNext")} onClick={() => { sfx.click(); setLine(nextSplash(line)); }}>
      <span key={line}>{localize(SPLASH[line][lang === "zh" ? 1 : 0], true)}</span>
    </button>
  );
}

export function Title(p: TitleProps) {
  const t = (k: string, ...a: (string | number)[]) => translate(p.lang, k, ...a);
  const [picking, setPicking] = useState(false);
  const tr = (en: string, zh: string) => (p.lang === "zh" ? zh : en);
  useEffect(() => playMusic("title"), []);
  return (
    <div className="front-stage">
      {<Skyline lat={p.spot?.lat ?? 0} lon={p.spot?.lon ?? -160} sky={p.weather?.sky ?? null} negative={p.negative} />}
      {p.weather && <Backdrop weather={p.weather} />}
      <Flock />
      <div className="front">
        <Fit className="fill">
        <div className="front-inner title-screen">
          <div className="title-head">
            <h1 className="logo"><PixelText text={t("title")} shadow /></h1>
            <SplashLine lang={p.lang} />
            <div className="stage-floor">
              <CharacterView look={p.look} walking n={4} dir="down" />
            </div>
          </div>
          <div className="title-actions">
            <div className="menu">
              {picking ? (
                <>
                  {(["easy", "quirky"] as Mode[]).map((m, n) => (
                    <Btn key={m} big autoFocus={!n} onClick={() => p.onNew(m)}>
                      {m === "easy" ? tr("EASY", "輕鬆") : tr("QUIRKY", "奇趣")}
                    </Btn>
                  ))}
                  <p className="mode-note">{tr("EASY: your lenders, pigeons and walk-ins help out.", "輕鬆：知識行員、信鴿和訪客都來幫忙。")}</p>
                  <p className="mode-note">{tr("QUIRKY: a proctored exam. On your own. No AI help, no other tabs.", "奇趣：如同監考。全靠自己。沒有 AI 幫忙，不准切換分頁。")}</p>
                  {p.resume && <p className="mode-note">{tr("A new game replaces the save for that mode.", "開新遊戲會覆蓋該模式的存檔。")}</p>}
                  <Btn onClick={() => setPicking(false)}>{t("back")}</Btn>
                </>
              ) : (
                <>
                  {p.resume && <Btn big autoFocus onClick={() => p.onResume(p.resume!)}><Icon name="play" />{t("cont")}</Btn>}
                  <Btn big autoFocus={!p.resume} onClick={() => setPicking(true)}>
                    {!p.resume && <Icon name="play" />}{t("newGame")}
                  </Btn>
                  <Btn big onClick={p.onMingle}><Icon name="hat" />{p.lang === "zh" ? "閒聚・休息日" : "MINGLE"}</Btn>
                  <Btn big onClick={p.onCustomize}><Icon name="hat" />{t("customize")}</Btn>
                  <div className="row center">
                    <Btn onClick={p.onSetup}><Icon name="gear" />{t("setup")}</Btn>
                    <Btn onClick={p.onCredits}>{t("creditsTitle")}</Btn>
                  </div>
                </>
              )}
            </div>
            <p className="mode-note">{tr("Nadir City", "納迪爾城")} · {nadirDate(1)[p.lang === "zh" ? 1 : 0]}</p>
          </div>
        </div>
        </Fit>
      </div>
      {p.weather && (
        <p className="sky-caption">
          {p.where}{p.lang === "zh" ? "：" : ": "}{SKY_NAME[p.weather.sky][p.lang === "zh" ? 1 : 0]}{p.lang === "zh" ? "，" : ", "}{localize(String(p.weather.temp))}<Sym>°C</Sym>
        </p>
      )}
    </div>
  );
}

const ROWS: [Slot, string][] = [["hat", "hat"], ["scarf", "scarf"], ["face", "face"], ["cape", "cape"]];
const TURNS: Dir[] = ["down", "left", "up", "right"];

export function Customize({ lang, look, onChange, onDone }: { lang: Lang; look: Look; onChange: (l: Look) => void; onDone: () => void }) {
  const t = (k: string) => translate(lang, k);
  const [turn, setTurn] = useState(0);
  const [walking, setWalking] = useState(true);
  const cycle = (slot: Slot, d: number) => {
    const list = WARDROBE[slot];
    const i = list.findIndex((w) => w.id === look[slot]);
    sfx.equip();
    onChange({ ...look, [slot]: list[(i + d + list.length) % list.length].id });
  };
  return (
    <div className="front">
      <Fit className="fill">
      <div className="front-inner">
        <h1 className="big-text"><PixelText text={t("customize")} /></h1>
        <div className="wardrobe">
          <div className="mirror">
            <CharacterView look={look} dir={TURNS[turn]} walking={walking} n={6} />
            <div className="row center">
              <Btn onClick={() => setTurn((turn + 1) % 4)}>{t("turnAround")}</Btn>
              <Btn on={walking} onClick={() => setWalking(!walking)}>{t("walking")}</Btn>
            </div>
          </div>
          <div className="choices">
            {ROWS.map(([slot, label]) => (
              <div className="choice" key={slot}>
                <span className="choice-label">{t(label)}</span>
                <Btn silent aria-label={`${t(label)} -`} onClick={() => cycle(slot, -1)}><Icon name="left" /></Btn>
                <output>{WARDROBE[slot].find((w) => w.id === look[slot])?.name[lang === "zh" ? 1 : 0]}</output>
                <Btn silent aria-label={`${t(label)} +`} onClick={() => cycle(slot, 1)}><Icon name="right" /></Btn>
              </div>
            ))}
          </div>
        </div>
        <div className="row center">
          <Btn
            silent
            onClick={() => {
              sfx.equip();
              const roll = (s: Slot) => WARDROBE[s][Math.floor(Math.random() * WARDROBE[s].length)].id;
              onChange({ hat: roll("hat"), scarf: roll("scarf"), face: roll("face"), cape: roll("cape") });
            }}
          >
            {t("random")}
          </Btn>
          <Btn big autoFocus onClick={onDone}>{t("done")}</Btn>
        </div>
      </div>
      </Fit>
    </div>
  );
}
