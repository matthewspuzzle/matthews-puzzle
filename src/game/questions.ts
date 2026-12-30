// What customers ask. Every question written here can be answered from inside
// the shop (the books, the map, the almanac, the abacus), so Quirky mode is fair.
import type { Pair } from "./i18n";
import { BLOCK_M, PLACES, blocksBetween, districtOf, place, type FestivalId, type Place } from "./nadir";

export type Shelf = "add" | "sub" | "mul" | "div" | "units" | "bases" | "formats" | "wiki" | "map" | "chess" | "drawer";
export type Question = {
  text: Pair;
  /** Accepted answers. Empty means any answer will do. */
  accept: string[];
  /** 1 to 20 N$, by difficulty. */
  price: number;
  /** Shown when the answer comes back wrong. */
  truth?: Pair;
  shelf?: Shelf;
  /** Answered with a sketch from the drawing desk. */
  draw?: boolean;
  /** Questions it may be wiser not to sell an answer to. */
  tag?: "private" | "grey" | "self";
  /** Written by a language model. */
  ai?: boolean;
};

export const int = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export const any = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const trim = (n: number) => String(Math.round(n * 1e6) / 1e6);

const sum = (text: Pair, value: number, price: number, shelf: Shelf, unit = ""): Question => {
  const v = `${trim(value)}${unit && ` ${unit}`}`;
  return { text, accept: [v], price, truth: [v, v], shelf };
};

export function mathQuestion(): Question {
  switch (int(0, 3)) {
    case 0: {
      const a = int(120, 9800), b = int(120, 9800);
      return sum([`What is ${a} + ${b}?`, `${a} + ${b} 是多少？`], a + b, 2, "add");
    }
    case 1: {
      const a = int(500, 9999), b = int(11, a - 1);
      return sum([`I had ${a} beans and sold ${b}. How many are left?`, `我原有 ${a} 顆豆子，賣掉 ${b} 顆。還剩幾顆？`], a - b, 3, "sub");
    }
    case 2: {
      const a = int(23, 480), b = int(12, 96);
      return sum([`${b} crates of ${a} bulbs each. How many bulbs?`, `${b} 箱燈泡，每箱 ${a} 顆。一共幾顆？`], a * b, 6, "mul");
    }
    default: {
      const b = int(6, 36), r = int(14, 260);
      return sum([`Split N$ ${b * r} between ${b} dockhands. How much each, in N$?`, `把 N$ ${b * r} 平分給 ${b} 位碼頭工人。每人幾 N$？`], r, 5, "div");
    }
  }
}

// factor to the base unit of each kind
const CONVERSIONS: [string, string, number, number][] = [
  ["in", "cm", 2.54, 1], ["ft", "m", 0.3048, 1], ["mi", "km", 1.609344, 1], ["yd", "m", 0.9144, 1],
  ["kg", "g", 1000, 1], ["lb", "kg", 0.45359237, 1], ["km", "m", 1000, 1], ["m", "cm", 100, 1],
  ["h", "min", 60, 1], ["d", "h", 24, 1], ["L", "mL", 1000, 1],
];
export function unitQuestion(): Question {
  const [from, to, f] = any(CONVERSIONS);
  const n = any([2, 5, 6, 10, 12, 25, 50, 100, 250]);
  const price = f === Math.round(f) ? 3 : 8;
  return sum([`What is ${n} ${from} in ${to}?`, `${n} ${from} 等於多少 ${to}？`], n * f, price, "units", to);
}

export function baseQuestion(): Question {
  const n = int(9, 250);
  if (Math.random() < 0.6) {
    const [base, en, zh] = any([[2, "binary", "二進位"], [16, "hexadecimal", "十六進位"], [8, "octal", "八進位"]] as const);
    const v = n.toString(base).toUpperCase();
    return { text: [`Write ${n} in ${en} for my radio set.`, `幫我把 ${n} 寫成${zh}，收音機要用。`], accept: [v], price: base === 2 ? 9 : 12, truth: [v, v], shelf: "bases" };
  }
  const v = n.toString(2);
  return sum([`My nephew left a note: ${v} in binary. What number is it?`, `姪子留了張字條：二進位的 ${v}。那是多少？`], n, 11, "bases");
}

export function roman(n: number) {
  let out = "";
  for (const [v, s] of [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]] as const)
    while (n >= v) { out += s; n -= v; }
  return out;
}
export function romanQuestion(): Question {
  const n = int(14, 1999);
  if (Math.random() < 0.5) return { text: [`Carve ${n} in Roman numerals for a foundation stone. What do I write?`, `奠基石上要用羅馬數字刻 ${n}。該怎麼寫？`], accept: [roman(n)], price: 7, truth: [roman(n), roman(n)], shelf: "formats" };
  return sum([`The old clock tower says ${roman(n)}. What year or number is that?`, `舊鐘樓上刻著 ${roman(n)}。那是多少？`], n, 7, "formats");
}

const named = (p: Place): string[] => [p.name[0], p.name[1], ...(p.short ?? [])];
export function mapQuestion(): Question {
  const shop = place("shop");
  const others = PLACES.filter((p) => p.kind !== "shop" && p.kind !== "lender");
  switch (int(0, 2)) {
    case 0: {
      const from = any([shop, shop, ...others.filter((p) => p.kind !== "gas")]);
      const gas = PLACES.filter((p) => p.kind === "gas").sort((a, b) => blocksBetween(from.at, a.at) - blocksBetween(from.at, b.at));
      if (blocksBetween(from.at, gas[0].at) === blocksBetween(from.at, gas[1].at)) return mapQuestion();
      const text: Pair = from === shop
        ? ["Where is the nearest gas station from here?", "離這裡最近的加油站在哪？"]
        : [`Which gas station is nearest to the ${from.name[0]}?`, `離${from.name[1]}最近的是哪個加油站？`];
      return { text, accept: named(gas[0]), price: 4, truth: gas[0].name, shelf: "map" };
    }
    case 1: {
      const to = any(others);
      return sum([`How far must I walk from here to the ${to.name[0]}, in m, along the blocks?`, `從這裡沿街走到${to.name[1]}要走幾 m？`], blocksBetween(shop.at, to.at) * BLOCK_M, 6, "map", "m");
    }
    default: {
      const to = any(others);
      const d = districtOf(to.at).name;
      return { text: [`Which district is the ${to.name[0]} in?`, `${to.name[1]}在哪一區？`], accept: [d[0], d[1], d[0].replace("The ", "")], price: 2, truth: d, shelf: "map" };
    }
  }
}

const fact = (en: string, zh: string, truth: Pair, price: number, ...also: string[]): Question => ({ text: [en, zh], accept: [...truth, ...also], price, truth, shelf: "wiki" });
const FACTS: Question[] = [
  fact("At what temperature does water freeze, in °C?", "水在幾 °C 結冰？", ["0 °C", "0 °C"], 1),
  fact("How many days has February in 1980, Nadir Year?", "納迪爾紀年 1980 年的二月有幾天？", ["28", "28"], 2, "28 days", "28天"),
  fact("Which planet is closest to the Sun?", "離太陽最近的是哪顆行星？", ["Mercury", "水星"], 2),
  fact("What is the largest planet?", "最大的行星是哪顆？", ["Jupiter", "木星"], 2),
  fact("How many legs has a spider?", "蜘蛛有幾條腿？", ["8", "八"], 1),
  fact("What is the currency of Nadir called?", "納迪爾的貨幣叫什麼？", ["Nadir Dollar", "納迪爾元"], 1, "N$"),
  fact("Who founded the Republic of Nadir?", "納迪爾共和國是誰建立的？", ["Ada Nadir", "艾達・納迪爾"], 4, "艾達納迪爾", "艾達"),
  fact("In which year, Nadir reckoning, was the Lenders' Guild formed?", "知識行公會在納迪爾紀年哪一年成立？", ["1931", "1931"], 5),
  fact("What does POSTman stand for?", "POSTman 是什麼的縮寫？", ["Positioned Ordinary Stationary Trustee", "定點平凡駐守受託人"], 8),
  fact("How many squares are there on a chessboard?", "西洋棋盤上有幾個小格？", ["64", "64"], 3, "64 squares"),
  fact("Which chess piece only moves on one colour?", "哪一種棋子永遠只走同一種顏色的格子？", ["Bishop", "主教"], 4, "象"),
  fact("What gas do plants take in from the air?", "植物從空氣中吸收什麼氣體？", ["Carbon dioxide", "二氧化碳"], 3, "CO2"),
  fact("How many strings has a violin?", "小提琴有幾根弦？", ["4", "四"], 2),
];
export const factQuestion = () => any(FACTS);

export function sillyQuestion(): Question {
  const n = int(3, 9);
  return any<() => Question>([
    () => sum([`${n} chickens and one confused goat walk in. How many legs? Count carefully, the goat insists.`, `${n} 隻雞和一隻迷糊的山羊走進來。一共幾條腿？山羊堅持要算仔細。`], n * 2 + 4, 4, "mul"),
    () => ({ text: ["Which is heavier: a kilogram of feathers, or a kilogram of regret?", "一公斤羽毛和一公斤後悔，哪個比較重？"], accept: ["same", "neither", "equal", "they weigh the same", "一樣", "一樣重", "相同"], price: 3, truth: ["the same", "一樣重"], shelf: "wiki" }),
    () => ({ text: ["Draw me a cat. My landlord forbids real ones.", "畫一隻貓給我。房東不准養真的。"], accept: [], price: int(4, 9), draw: true, shelf: "drawer" }),
    () => ({ text: ["My goldfish looks bored. Sketch it a friend.", "我的金魚好像很無聊。畫個朋友給牠。"], accept: [], price: int(3, 8), draw: true, shelf: "drawer" }),
    () => ({ text: ["If I shout at my radio, can the singer hear me?", "我對著收音機大喊，歌手聽得見嗎？"], accept: ["no", "不能", "聽不見", "不會", "no, they cannot"], price: 1, truth: ["no", "聽不見"] }),
    () => sum([`I sneeze once every ${n} minutes. How many sneezes in ${n * 60} minutes?`, `我每 ${n} 分鐘打一個噴嚏。${n * 60} 分鐘會打幾個？`], 60, 2, "div"),
  ])();
}

export function mysteryQuestion(name: Pair): Question {
  return any<Question>([
    { text: ["What did I dream last night? Take your time.", "我昨晚夢見了什麼？慢慢想。"], accept: [], price: int(9, 20) },
    { text: ["What is the name of the street that is not on the map?", "地圖上沒有的那條街叫什麼？"], accept: [], price: int(10, 20), shelf: "map" },
    { text: ["Which page did the book erase while you slept?", "你睡著時，書抹掉了哪一頁？"], accept: [], price: int(8, 16), shelf: "wiki" },
    { text: ["When did you first open this shop? Be certain.", "你是哪一天開這家店的？要確定。"], accept: [], price: int(6, 12), tag: "self" },
    { text: [`Where does ${name[0]} live? I only want to say hello. At night.`, `${name[1]}住在哪裡？我只是想打個招呼。趁晚上。`], accept: [], price: 20, tag: "private", shelf: "map" },
  ]);
}

/** The man in the grey coat only asks what other customers asked. */
export function greyQuestion(name: Pair): Question {
  return { text: [`Good day. What did ${name[0]} ask you? I pay in exact change.`, `日安。${name[1]}剛才問了你什麼？我付錢從不找零。`], accept: [], price: 13, tag: "grey" };
}

const ZODIAC: Pair[] = [["Rat", "鼠"], ["Ox", "牛"], ["Tiger", "虎"], ["Rabbit", "兔"], ["Dragon", "龍"], ["Snake", "蛇"], ["Horse", "馬"], ["Goat", "羊"], ["Monkey", "猴"], ["Rooster", "雞"], ["Dog", "狗"], ["Pig", "豬"]];

export function festiveQuestion(id: FestivalId, year: number): Question {
  switch (id) {
    case "cny": {
      // the new lunar year that the nearest festival opens
      const z = ZODIAC[(((year - 4) % 12) + 12) % 12];
      if (Math.random() < 0.5) return { text: [`Chinese New Year of ${year - 47}, Nadir reckoning. Which zodiac animal is coming?`, `納迪爾紀年 ${year - 47} 年的農曆新年，是什麼生肖年？`], accept: [z[0], z[1], `${z[1]}年`, `year of the ${z[0]}`], price: 5, truth: z, shelf: "wiki" };
      const n = int(6, 18), each = any([8, 18, 28]);
      return sum([`${n} red packets for the reunion dinner, N$ ${each} in each. How much in all?`, `團圓飯要包 ${n} 封紅包，每封 N$ ${each}。一共多少？`], n * each, 4, "mul");
    }
    case "christmas": {
      if (Math.random() < 0.5) return { text: ["How many reindeer pull the sleigh, counting Rudolph?", "算上魯道夫，拉雪橇的馴鹿有幾隻？"], accept: ["9", "nine", "九"], price: 4, truth: ["9", "9"], shelf: "wiki" };
      const n = int(9, 24);
      return sum([`Christmas crackers come ${n} to a box, and I need 12 boxes. How many crackers?`, `聖誕拉炮一盒 ${n} 個，我要 12 盒。一共幾個？`], n * 12, 4, "mul");
    }
    case "deepavali": {
      if (Math.random() < 0.5) return { text: ["Deepavali is the festival of what? One word for my daughter's school card.", "屠妖節又叫什麼節？女兒的賀卡要用。"], accept: ["light", "lights", "festival of lights", "光明", "燈", "光明節", "燈節", "萬燈節"], price: 3, truth: ["lights", "光明節"], shelf: "wiki" };
      const a = int(6, 15), b = int(7, 14);
      return sum([`${a} rows of ${b} oil lamps for the doorstep. How many lamps must I fill?`, `門口要排 ${a} 排油燈，每排 ${b} 盞。要添幾盞油？`], a * b, 4, "mul");
    }
    case "eid": {
      if (Math.random() < 0.5) return { text: ["Which month of fasting ends when Eid al-Fitr arrives?", "開齋節到來時，結束的是哪個齋戒月？"], accept: ["Ramadan", "齋戒月", "賴買丹月", "拉瑪丹"], price: 3, truth: ["Ramadan", "齋戒月"], shelf: "wiki" };
      const k = int(3, 9);
      return sum([`My ketupat recipe takes 2 kg of rice for 20 guests. ${k * 20} are coming. How much rice?`, `馬來粽食譜：20 位客人用 2 kg 米。今年來 ${k * 20} 位，要幾 kg？`], k * 2, 5, "mul", "kg");
    }
    case "midautumn": {
      const n = int(7, 25);
      return sum([`${n} boxes of mooncakes with 4 in each. How many mooncakes to share?`, `${n} 盒月餅，每盒 4 個。一共幾個可以分？`], n * 4, 3, "mul");
    }
    default: {
      const h = int(1, 5), m = int(1, 11) * 5;
      return sum([`It is ${h} h ${m} min before the New Year fireworks. How many minutes is that?`, `跨年煙火還有 ${h} h ${m} min。那是多少 min？`], h * 60 + m, 4, "units", "min");
    }
  }
}

export const examQuestion = () => any([unitQuestion, baseQuestion, romanQuestion, mathQuestion, factQuestion])();
export const everydayQuestion = () => any([mathQuestion, mathQuestion, unitQuestion, unitQuestion, baseQuestion, romanQuestion, mapQuestion, factQuestion])();
