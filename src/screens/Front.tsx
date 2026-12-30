// Title, character customisation and level splash screens.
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
import { LEVELS } from "../game/levels";
import { localize } from "../game/locale";
import { WARDROBE, type Look, type Slot } from "../game/cosmetics";
import type { Dir } from "../game/render";
import { Btn, CharacterView, Icon } from "../ui/kit";

type TitleProps = {
  lang: Lang;
  look: Look;
  unlocked: number;
  /** Level to go back to, if there is anything to go back to. */
  resume: number | null;
  weather: Weather | null;
  where: string;
  /** Coordinates of the weather place, for its skyline. */
  spot: { lat: number; lon: number } | null;
  negative: boolean;
  onStart: (level: number) => void;
  onNew: () => void;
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
  const [sure, setSure] = useState(false);
  useEffect(() => playMusic("title"), []);
  const resume = p.resume !== null;
  return (
    <div className="front-stage">
      {p.spot && <Skyline lat={p.spot.lat} lon={p.spot.lon} sky={p.weather?.sky ?? null} negative={p.negative} />}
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
              {resume && <Btn big autoFocus onClick={() => p.onStart(p.resume!)}><Icon name="play" />{t("cont")}</Btn>}
              {/* starting over erases saved levels, so it asks twice */}
              <Btn big autoFocus={!resume} onClick={() => (resume && !sure ? setSure(true) : p.onNew())} onBlur={() => setSure(false)}>
                {!resume && <Icon name="play" />}{sure ? t("eraseSure") : t("newGame")}
              </Btn>
              <Btn big onClick={p.onCustomize}><Icon name="hat" />{t("customize")}</Btn>
              <div className="row center">
                <Btn onClick={p.onSetup}><Icon name="gear" />{t("setup")}</Btn>
                <Btn onClick={p.onCredits}>{t("creditsTitle")}</Btn>
              </div>
            </div>
            <div className="level-picks">
              {LEVELS.map((lv, i) => (
                <Btn key={lv.id} disabled={i >= p.unlocked} onClick={() => p.onStart(i)} title={lv.name[p.lang === "zh" ? 1 : 0]}>
                  {i < p.unlocked ? lv.id : "?"}
                </Btn>
              ))}
            </div>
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

type SplashProps = {
  lang: Lang;
  look: Look;
  index: number; // level about to be entered; LEVELS.length once the campaign is done
  cleared?: { turns: number; steps: number };
  onEnter: () => void;
  onTitle: () => void;
};

export function Splash({ lang, look, index, cleared, onEnter, onTitle }: SplashProps) {
  const t = (k: string, ...a: (string | number)[]) => translate(lang, k, ...a);
  const level = LEVELS[index];
  useEffect(() => sfx.splash(), []);
  return (
    <div className="front">
      <Fit className="fill">
      <div className="front-inner splash">
        {cleared && (
          <div className="cleared">
            <p className="banner">{t("levelClear")}</p>
            <p>{localize(t("score", cleared.turns, cleared.steps))}</p>
          </div>
        )}
        {level ? (
          <div className="title-card">
            <p>{localize(t("level", level.id))}</p>
            <h1 className="big-text"><PixelText text={level.name[lang === "zh" ? 1 : 0]} /></h1>
          </div>
        ) : (
          <div className="title-card">
            <h1 className="big-text"><PixelText text={t("complete")} /></h1>
            <p>{t("completeText")}</p>
          </div>
        )}
        <CharacterView look={look} walking n={3} dir={level ? "up" : "down"} />
        <div className="row center">
          {level && <Btn big autoFocus onClick={onEnter}><Icon name="play" />{t("enter")}</Btn>}
          <Btn big={!level} autoFocus={!level} onClick={onTitle}><Icon name="home" />{t("menu")}</Btn>
        </div>
      </div>
      </Fit>
    </div>
  );
}
