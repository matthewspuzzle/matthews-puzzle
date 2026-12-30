// Setup, shared by the title screen and the levels.
import { translate } from "../game/i18n";
import { nowPlaying, onTrack, sfx, skipTrack } from "../game/audio";
import { useEffect, useState } from "react";
import type { Settings } from "../game/settings";
import { Btn, Slider, Window } from "./kit";
import LocationSetting from "./LocationSetting";
import type { Status } from "../game/weather";

type Props = { settings: Settings; onChange: (s: Partial<Settings>) => void; onClose: () => void; status: Status; onRetry: () => void };

export function Setup({ settings, onChange, onClose, status, onRetry }: Props) {
  const lang = settings.lang;
  const t = (k: string) => translate(lang, k);
  const [track, setTrack] = useState(nowPlaying);
  useEffect(() => onTrack(() => setTrack(nowPlaying())), []);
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
    <Window title={t("setup")} onClose={onClose} className="setup-window">
      <div className="scroll grow">
        <div className="setup-grid">
        <div className="stack-list">
          {toggle(t("sound"), settings.sound, (sound) => onChange({ sound }))}
          <div className="row"><span>{t("volume")}</span><Slider label={t("volume")} value={settings.volume} onChange={(volume) => onChange({ volume })} /></div>
          {toggle(t("music"), settings.music, (music) => onChange({ music }))}
          <div className="row"><span>{t("musicVolume")}</span><Slider label={t("musicVolume")} value={settings.musicVolume} onChange={(musicVolume) => onChange({ musicVolume })} /></div>
        <div className="now-playing">
          <p className="center-text">{lang === "zh" ? "正在播放" : "NOW PLAYING"} {track.n}/{track.of}</p>
          <div className="row">
            <Btn silent mini aria-label={lang === "zh" ? "上一首" : "Previous track"} onClick={() => { sfx.down(); skipTrack(-1); }}>&lt;</Btn>
            <p className="wrap center-text">{track.title}<small>{track.by}</small></p>
            <Btn silent mini aria-label={lang === "zh" ? "下一首" : "Next track"} onClick={() => { sfx.up(); skipTrack(1); }}>&gt;</Btn>
          </div>
        </div>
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
        <div className="stack-list">
          <LocationSetting lang={lang} place={settings.place} status={status} onPlace={(place) => onChange({ place })} onRetry={onRetry} />
        </div>
        </div>
      </div>
    </Window>
  );
}
