// The Wiki book. Facts only: working things out is the game.
import type { Lang } from "./i18n";

export type WikiPage = { title: string; body?: string[]; sprites?: string[] };

export const SPRITE_DESC: Record<Lang, Record<string, string>> = {
  en: {
    Mover: "Moves on foot.",
    Feeler: "Feels what it touches.",
    Looker: "Looks at what is in front.",
    Interactor: "Interacts with what is in front.",
    Rememberer: "Remembers the words you pick.",
    Retriever: "Retrieves the result in mind.",
    Forgetter: "Forgets the marked spaces.",
    Adder: "Adds a + b, from -20 to 20.",
    Subtractor: "Subtracts a − b, from -20 to 20.",
    Multiplier: "Multiplies a × b, from -20 to 20.",
    Divider: "Divides a ÷ b, from -20 to 20.",
    Answerer: "Answers with the marked spaces.",
    Knocker: "Knocks.",
    Kicker: "Kicks.",
  },
  zh: {
    Mover: "用雙腳移動。",
    Feeler: "以觸覺得知碰到什麼。",
    Looker: "觀看眼前。",
    Interactor: "與眼前的東西互動。",
    Rememberer: "記憶你選的詞。",
    Retriever: "取回心中的答案。",
    Forgetter: "遺忘已標記的格子。",
    Adder: "相加 a + b，範圍 -20 到 20。",
    Subtractor: "相減 a − b，範圍 -20 到 20。",
    Multiplier: "相乘 a × b，範圍 -20 到 20。",
    Divider: "相除 a ÷ b，範圍 -20 到 20。",
    Answerer: "回答標記的格子。",
    Knocker: "敲擊一下。",
    Kicker: "踢擊一下。",
  },
};

const A = ["Mover", "Feeler", "Looker", "Interactor", "Rememberer", "Retriever", "Forgetter"];
const B = ["Adder", "Subtractor", "Multiplier", "Divider", "Answerer", "Knocker", "Kicker"];

export const WIKI: Record<Lang, WikiPage[]> = {
  en: [
    { title: "HOW TO PLAY", body: ["Escape the maze.", "The mind holds 8 entries.", "It works sums from -20 to 20.", "Each level has 2 pigeons. They carry typed sheets of up to 50 characters.", "From level 2, you get 30 moves.", "Every level has a Postman in his own room. Use Interactor to hand him a typed sheet.", "Your backpack holds an abacus: 15 whole lines, 10 fraction lines, 10 beads each."] },
    { title: "BUTTONS", body: ["Move with arrow keys, WASD or a swipe.", "Press a word once for the word alone. Press twice quickly to keep its punctuation and symbols.", "Press Q or drag onto the map to put an item down.", "Press Esc to shut a panel.", "On touch screens, hold before dragging."] },
    { title: "SPRITE LIST 1", sprites: A },
    { title: "SPRITE LIST 2", sprites: B },
  ],
  zh: [
    { title: "玩法", body: ["逃出迷宮。", "心智可放 8 筆。", "能計算 -20 到 20。", "每關有 2 隻信鴿，可攜帶 50 字元內的打字稿。", "第 2 關起有 30 次行動。", "每一關都有一位郵差待在自己的房間。用互動者把打字稿交給他。", "背包裡有一把算盤：整數 15 桿、小數 10 桿，每桿 10 珠。"] },
    { title: "按鍵", body: ["用方向鍵、WASD 或滑動來移動。", "點一下詞語只取詞本身；快速點兩下會連同標點符號一起取。", "按 Q 或拖到地圖上，即可放下物品。", "按 Esc 收起面板。", "觸控螢幕請先按住再拖。"] },
    { title: "精靈表一", sprites: A },
    { title: "精靈表二", sprites: B },
  ],
};
