// Between 1 and 4 in the morning, local time, the game suggests bed.
import { useEffect, useState } from "react";
import { translate, type Lang } from "../game/i18n";
import Fit from "./Fit";
import PixelText from "./PixelText";
import { Art, Btn } from "./kit";

const OWL = [
  "..XX............XX..",
  "..XXX..........XXX..",
  "..XXXXXXXXXXXXXXXX..",
  ".XXXXXXXXXXXXXXXXXX.",
  ".XX....XXXXXX....XX.",
  ".X......XXXX......X.",
  ".X..XX..XXXX..XX..X.",
  ".X..XX..X..X..XX..X.",
  ".XX....XX..XX....XX.",
  ".XXXXXXXXXXXXXXXXXX.",
  ".XXX............XXX.",
  ".XX..X..X..X..X..XX.",
  ".XX...XX....XX...XX.",
  ".XXX............XXX.",
  "..XXX..X..X..X.XXX..",
  "...XXXXXXXXXXXXXX...",
  ".....XX......XX.....",
  "....X.XX....XX.X....",
];

const late = () => {
  const h = new Date().getHours();
  return h >= 1 && h < 4;
};

export function useNightOwl() {
  const [owl, setOwl] = useState<null | "warn" | "asleep">(() => (late() ? "warn" : null));
  useEffect(() => {
    let seen = late() ? new Date().toDateString() : "";
    // coming back to a tab left open counts as visiting again, once a night
    const check = () => {
      if (document.visibilityState === "visible" && late() && seen !== new Date().toDateString()) {
        seen = new Date().toDateString();
        setOwl("warn");
      }
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  return [owl, setOwl] as const;
}

export default function NightOwl({ lang, state, onState }: { lang: Lang; state: "warn" | "asleep"; onState: (s: null | "asleep") => void }) {
  const t = (k: string, ...a: string[]) => translate(lang, k, ...a);
  const [now] = useState(() => new Date());
  const time = now.toLocaleTimeString(lang === "zh" ? "zh-Hant-TW" : "en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <div className="owl" role="alertdialog" aria-modal="true" aria-label={t("owlTitle")}>
      <Fit className="fill">
      <div className="owl-card">
        <Art rows={OWL} n={window.matchMedia("(max-height: 520px)").matches ? 2 : 3} className="culprit" />
        {state === "warn" ? (
          <>
            <h2 className="owl-title"><PixelText text={t("owlTitle")} n={2} /></h2>
            <p>{t("owlBody", time)}</p>
            <p className="dim">{t("owlSaved")}</p>
            <div className="row center">
              <Btn big autoFocus onClick={() => onState("asleep")}>{t("owlSleep")}</Btn>
              <Btn onClick={() => onState(null)}>{t("owlStay")}</Btn>
            </div>
          </>
        ) : (
          <>
            <h2 className="owl-title"><PixelText text="Zzz" n={2} /></h2>
            <p>{t("owlAsleep")}</p>
            <Btn onClick={() => onState(null)}>{t("owlWake")}</Btn>
          </>
        )}
      </div>
      </Fit>
    </div>
  );
}
