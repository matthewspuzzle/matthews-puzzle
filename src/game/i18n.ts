import data from "./original.json";

export type Lang = "en" | "zh";
export type Pair = [string, string];

const EXTRA: Record<string, Pair> = {
  menu: ["MENU", "主選單"],
  newGame: ["NEW CAMPAIGN", "新戰役"],
  cont: ["CONTINUE", "繼續"],
  customize: ["CHARACTER", "角色裝扮"],
  subtitle: ["a very literal maze puzzle", "一個非常照字面的迷宮謎題"],
  enter: ["ENTER LEVEL", "進入關卡"],
  level: ["LEVEL {0}", "第 {0} 關"],
  complete: ["CAMPAIGN COMPLETE", "全部通關"],
  completeText: ["You got here. Now you know how.", "你走到了這裡。現在你知道怎麼走的了。"],
  back: ["BACK", "返回"],
  done: ["DONE", "完成"],
  random: ["SURPRISE ME", "隨機搭配"],
  turnAround: ["TURN AROUND", "轉身"],
  hat: ["HAT", "帽子"],
  scarf: ["SCARF", "圍巾"],
  face: ["FACE", "臉部"],
  cape: ["BACK ITEM", "背飾"],
  music: ["MUSIC", "音樂"],
  musicVolume: ["MUSIC VOLUME", "音樂音量"],
  typewriter: ["TYPEWRITER", "打字機"],
  drawer: ["DRAWER", "畫桌"],
  takePaper: ["TAKE PAPER", "取走紙張"],
  wipe: ["NEW SHEET", "換新紙"],
  typeHint: ["Only here can you write your thoughts.", "只有在這裡能寫下你的想法。"],
  typePlaceholder: ["type...", "打字……"],
  onPaper: ["TAP A WORD TO PICK IT", "點一個詞來選取"],
  remember: ["REMEMBER", "記住"],
  pickFirst: ["pick a word", "先選一個詞"],
  pencil: ["PENCIL", "鉛筆"],
  brush: ["BRUSH", "粗筆"],
  line: ["LINE", "直線"],
  box: ["BOX", "方框"],
  fill: ["FILL", "填滿"],
  eraser: ["ERASER", "橡皮"],
  undo: ["UNDO", "復原"],
  typedPaper: ["typed paper", "打字紙"],
  drawnPaper: ["drawing", "圖畫紙"],
  paperTaken: ["took the {0}", "拿了{0}"],
  noRoom: ["inventory full", "物品欄已滿"],
  blank: ["the paper is blank", "紙上什麼都沒有"],
  dropIt: ["DROP", "丟下"],
  tear: ["TEAR UP", "撕掉"],
  aTypewriter: ["a typewriter", "一部打字機"],
  aDrawer: ["a drawing desk", "一張畫桌"],
  givePaper: ["Pigeons only carry typed paper. Write your question on a typewriter and bring it here.", "信鴿只帶打字紙。請在打字機寫下問題，再帶過來。"],
  sendThis: ["SEND", "寄出"],
  turnTo: ["TURN TO MARKED", "翻到標記處"],
  needMarks: ["needs 2 marked numbers", "需要標記 2 個數字"],
  turned: ["turned to the page", "翻到了那一頁"],
  dragHere: ["snap sprites here", "把精靈扣在這裡"],
  opened: ["The door is open.", "門開了。"],
  use: ["USE", "使用"],
  walking: ["WALK", "行走"],
};

const SPRITES_EXTRA = data.sprites as Record<Lang, Record<string, string>>;

export function translate(lang: Lang, key: string, ...args: (string | number)[]): string {
  const base = (data[lang] as Record<string, string>)[key];
  const s = base ?? EXTRA[key]?.[lang === "zh" ? 1 : 0] ?? key;
  return args.reduce<string>((acc, v, i) => acc.replace(`{${i}}`, String(v)), s);
}

export const spriteName = (lang: Lang, name: string) => SPRITES_EXTRA[lang][name] ?? name;
export const bookName = (lang: Lang, op: string) => (data.books as Record<Lang, Record<string, string>>)[lang][op];
