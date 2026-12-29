// The one place in the game for credits and copyright.
import { translate, type Lang } from "../game/i18n";
import { Window } from "./kit";

const ROWS: Record<Lang, [string, string][]> = {
  en: [
    ["Game", "Copyright (c) 2026 Matthew's Puzzle. Released under the MIT License."],
    ["Concept", "Matthew"],
    ["Font", "Fusion Pixel by TakWolf. Copyright (c) 2022 TakWolf. SIL Open Font License 1.1."],
    ["Pigeon answers", "Pollinations.AI and LLM7"],
    ["Weather data", "Open-Meteo.com, licensed CC BY 4.0"],
    ["Place search", "Open-Meteo.com and © OpenStreetMap contributors"],
  ],
  zh: [
    ["遊戲", "Copyright (c) 2026 Matthew's Puzzle。以 MIT 授權條款發布。"],
    ["構想", "Matthew"],
    ["字型", "TakWolf 製作的縫合像素字型。Copyright (c) 2022 TakWolf。SIL Open Font License 1.1。"],
    ["信鴿解答", "Pollinations.AI 與 LLM7"],
    ["天氣資料", "Open-Meteo.com，採 CC BY 4.0 授權"],
    ["地點搜尋", "Open-Meteo.com 與 © OpenStreetMap 貢獻者"],
  ],
};

export default function Credits({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  return (
    <Window title={translate(lang, "creditsTitle")} onClose={onClose} className="credits-window">
      <dl className="credits">
        {ROWS[lang].map(([what, who]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{who}</dd>
          </div>
        ))}
      </dl>
    </Window>
  );
}
