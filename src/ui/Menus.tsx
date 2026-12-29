// Setup, shared by the title screen and the levels.
import { translate } from "../game/i18n";
import { sfx } from "../game/audio";
import type { Settings } from "../game/settings";
import { Btn, Slider, Window } from "./kit";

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
