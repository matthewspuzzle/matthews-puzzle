// The Wiki book. Facts only: working things out is the game.
import type { Lang } from "./i18n";

export type WikiPage = { title: string; body?: string[]; sprites?: string[] };

export const SPRITE_DESC: Record<Lang, Record<string, string>> = {
  en: {
    Mover: "Moves on foot.",
    Feeler: "Tells what it touches.",
    Looker: "Views what is in front.",
    Interactor: "Operates the thing in front.",
    Rememberer: "Saves the words you pick.",
    Retriever: "Saves the result in mind.",
    Forgetter: "Clears the marked spaces.",
    Adder: "a + b, from -20 to 20.",
    Subtractor: "a − b, from -20 to 20.",
    Multiplier: "a × b, from -20 to 20.",
    Divider: "a ÷ b, from -20 to 20.",
    Answerer: "Speaks the marked spaces.",
    Knocker: "Gives a knock.",
    Kicker: "Gives a kick.",
  },
  zh: {
    Mover: "用腳走路。",
    Feeler: "告訴你碰到了什麼。",
    Looker: "查看眼前。",
    Interactor: "操作眼前的東西。",
    Rememberer: "保存你選的詞。",
    Retriever: "保存心中的答案。",
    Forgetter: "清除已標記的格子。",
    Adder: "a + b，範圍 -20 到 20。",
    Subtractor: "a − b，範圍 -20 到 20。",
    Multiplier: "a × b，範圍 -20 到 20。",
    Divider: "a ÷ b，範圍 -20 到 20。",
    Answerer: "唸出標記的格子。",
    Knocker: "敲一敲。",
    Kicker: "踹一腳。",
  },
};

const A = ["Mover", "Feeler", "Looker", "Interactor", "Rememberer", "Retriever", "Forgetter"];
const B = ["Adder", "Subtractor", "Multiplier", "Divider", "Answerer", "Knocker", "Kicker"];

export const WIKI: Record<Lang, WikiPage[]> = {
  en: [
    { title: "HOW TO PLAY", body: ["Escape the maze.", "Memory holds 8 entries.", "The mind handles -20 to 20.", "Each level has 2 pigeons. They carry typed sheets of up to 50 characters.", "From level 2, you get 30 moves."] },
    { title: "BUTTONS", body: ["Move with arrow keys, WASD or a swipe.", "Press Q or drag onto the map to put an item down.", "Press Esc to shut a panel.", "On touch screens, hold before dragging."] },
    { title: "SPRITE LIST 1", sprites: A },
    { title: "SPRITE LIST 2", sprites: B },
  ],
  zh: [
    { title: "玩法", body: ["逃出迷宮。", "記憶可放 8 筆。", "心智能處理 -20 到 20。", "每關有 2 隻信鴿，可攜帶 50 字元內的打字稿。", "第 2 關起有 30 次行動。"] },
    { title: "按鍵", body: ["用方向鍵、WASD 或滑動來走路。", "按 Q 或拖到地圖上，即可放下物品。", "按 Esc 收起面板。", "觸控螢幕請先按住再拖。"] },
    { title: "精靈表一", sprites: A },
    { title: "精靈表二", sprites: B },
  ],
};
