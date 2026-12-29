// The Wiki book. Facts only: working things out is the game.
import type { Lang } from "./i18n";

export type WikiPage = { title: string; body?: string[]; sprites?: string[] };

export const SPRITE_DESC: Record<Lang, Record<string, string>> = {
  en: {
    Mover: "Walks.",
    Feeler: "Reports touch.",
    Looker: "Sees ahead.",
    Interactor: "Uses the object ahead.",
    Rememberer: "Stores picked words.",
    Retriever: "Stores the held result.",
    Forgetter: "Empties marked slots.",
    Adder: "a + b. -20 to 20.",
    Subtractor: "a − b. -20 to 20.",
    Multiplier: "a × b. -20 to 20.",
    Divider: "a ÷ b. -20 to 20.",
    Answerer: "Says marked slots.",
    Knocker: "Knocks.",
    Kicker: "Kicks.",
  },
  zh: {
    Mover: "行走。",
    Feeler: "回報觸感。",
    Looker: "看前方。",
    Interactor: "使用前方物件。",
    Rememberer: "存下選取的詞。",
    Retriever: "存下心中結果。",
    Forgetter: "清空標記格。",
    Adder: "a + b。-20 至 20。",
    Subtractor: "a − b。-20 至 20。",
    Multiplier: "a × b。-20 至 20。",
    Divider: "a ÷ b。-20 至 20。",
    Answerer: "說出標記格。",
    Knocker: "敲。",
    Kicker: "踢。",
  },
};

const A = ["Mover", "Feeler", "Looker", "Interactor", "Rememberer", "Retriever", "Forgetter"];
const B = ["Adder", "Subtractor", "Multiplier", "Divider", "Answerer", "Knocker", "Kicker"];

export const WIKI: Record<Lang, WikiPage[]> = {
  en: [
    { title: "RULES", body: ["Find the way out.", "Memory: 8 slots.", "Mind: -20 to 20.", "Pigeons: 2 per level. Typed paper, 50 characters.", "Level 2 onward: 30 tries."] },
    { title: "CONTROLS", body: ["Walk: arrows, WASD, swipe.", "Drop: Q or drag to map.", "Close: Esc.", "Touch drag: hold first."] },
    { title: "SPRITES I", sprites: A },
    { title: "SPRITES II", sprites: B },
    { title: "CREDITS", body: ["Concept: Matthew.", "Font: Fusion Pixel by TakWolf, OFL 1.1.", "Pigeons: Pollinations.AI, LLM7.", "Weather: Open-Meteo.com, CC BY 4.0.", "Places: © OpenStreetMap."] },
  ],
  zh: [
    { title: "規則", body: ["找到出路。", "記憶：8 格。", "心智：-20 至 20。", "信鴿：每關 2 隻。限打字紙，50 字元。", "第 2 關起：30 次。"] },
    { title: "操作", body: ["行走：方向鍵、WASD、滑動。", "丟下：Q 或拖到地圖。", "關閉：Esc。", "觸控拖曳：先按住。"] },
    { title: "精靈 一", sprites: A },
    { title: "精靈 二", sprites: B },
    { title: "製作", body: ["構想：Matthew。", "字型：TakWolf 縫合像素字型，OFL 1.1。", "信鴿：Pollinations.AI、LLM7。", "天氣：Open-Meteo.com，CC BY 4.0。", "地名：© OpenStreetMap。"] },
  ],
};
