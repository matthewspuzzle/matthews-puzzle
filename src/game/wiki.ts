// The Wiki book, now an almanac of Nadir. Facts only: working things out is the game.
import type { Lang } from "./i18n";

export type WikiPage = { title: string; body: string[] };

export const WIKI: Record<Lang, WikiPage[]> = {
  en: [
    { title: "THE LENDER", body: ["Serve customers from 08:00 to 18:00.", "A question earns N$ 1 to N$ 20.", "Answer by chat or hand over a typed sheet. Any wording will do. Give the unit too.", "You may refuse any customer.", "Rent and wages are paid each evening.", "Mr. Jimmy and Ms. Lang lend alongside you.", "The POSTman upstairs hears legal matters and emergencies only. Jokes get you thrown out."] },
    { title: "BUTTONS", body: ["Move with arrow keys, WASD, a swipe, or tap a spot.", "Press a word once for the word alone. Press twice quickly to keep its punctuation and symbols.", "REMEMBER keeps picked words. Tap a memory slot to mark it.", "Press Esc to shut a panel.", "Reading costs no time. A book in a lender's hands must wait."] },
    { title: "NADIR", body: ["The Republic of Nadir is a city-state.", "It was founded by Ada Nadir.", "Its money is the Nadir Dollar, N$.", "The Lenders' Guild was formed in 1931.", "Nadir Year 1980 began on a Friday.", "POSTman: Positioned Ordinary Stationary Trustee."] },
    { title: "NATURE", body: ["Water freezes at 0 °C and boils at 100 °C.", "Mercury is the planet closest to the Sun.", "Jupiter is the largest planet.", "Spiders have 8 legs. Hens have 2. Goats have 4.", "Plants take in carbon dioxide.", "A kilogram of anything weighs the same as a kilogram of anything else."] },
    { title: "CALENDAR", body: ["April, June, September and November have 30 days.", "February has 28 days, and 29 in leap years.", "1980, Nadir reckoning, is not a leap year.", "The other months have 31 days."] },
    { title: "FESTIVALS", body: ["Deepavali is the festival of lights.", "Eid al-Fitr ends the fasting month of Ramadan.", "Christmas is on 25 December. Rudolph joins 8 other reindeer.", "Mid-Autumn is for mooncakes and lanterns.", "Chinese New Year opens a new zodiac year."] },
    { title: "ZODIAC", body: ["Nadir Year 1979: Horse.", "1980: Goat.", "1981: Monkey.", "1982: Rooster.", "1983: Dog.", "1984: Pig.", "1985: Rat. Then Ox, Tiger, Rabbit, Dragon, Snake."] },
    { title: "PASTIMES", body: ["A chessboard has 64 squares.", "A bishop stays on one colour.", "A violin has 4 strings.", "Radios speak but do not listen."] },
    { title: "MARGINS", body: ["Someone has pencilled: \"He pays in exact change.\"", "\"Do not sell him the neighbours.\"", "\"Page forty was here yesterday.\"", "\"The last borrower answered everything.\""] },
  ],
  zh: [
    { title: "知識行", body: ["每天 08:00 到 18:00 招呼客人。", "一條問題收 N$ 1 到 N$ 20。", "可以打字回答，也可以交出打字稿。措辭不拘，單位要寫。", "任何客人你都可以拒絕。", "每晚結付房租和工錢。", "吉米先生和郎女士是你的知識行員。", "樓上的郵差只受理法律事務和緊急情況。開玩笑會被轟出去。"] },
    { title: "按鍵", body: ["用方向鍵、WASD、滑動或點地板來移動。", "點一下詞語只取詞本身；快速點兩下會連同標點符號一起取。", "「記憶」保存所選的詞。點記憶格即可標記。", "按 Esc 收起面板。", "看書不花時間。知識行員手上的書要等他們看完。"] },
    { title: "納迪爾", body: ["納迪爾共和國是一個城邦。", "由艾達・納迪爾建立。", "貨幣是納迪爾元 N$。", "知識行公會成立於 1931 年。", "納迪爾紀年 1980 年從星期五開始。", "POSTman：定點平凡駐守受託人。"] },
    { title: "自然", body: ["水在 0 °C 結冰，100 °C 沸騰。", "水星離太陽最近。", "木星是最大的行星。", "蜘蛛有八條腿。雞有兩條。山羊有四條。", "植物吸收二氧化碳。", "一公斤的任何東西，和一公斤的另一樣一樣重。"] },
    { title: "曆法", body: ["四、六、九、十一月有 30 天。", "二月有 28 天，閏年 29 天。", "納迪爾紀年 1980 年不是閏年。", "其餘月份有 31 天。"] },
    { title: "節日", body: ["屠妖節又稱光明節。", "開齋節結束齋戒月。", "聖誕節在 12 月 25 日。魯道夫加上另外八隻馴鹿。", "中秋節吃月餅、提燈籠。", "農曆新年開啟新的生肖年。"] },
    { title: "生肖", body: ["納迪爾紀年 1979：馬。", "1980：羊。", "1981：猴。", "1982：雞。", "1983：狗。", "1984：豬。", "1985：鼠。其後是牛、虎、兔、龍、蛇。"] },
    { title: "消遣", body: ["西洋棋盤有 64 格。", "主教只走一種顏色。", "小提琴有四根弦。", "收音機只說話，不聽話。"] },
    { title: "頁邊", body: ["有人用鉛筆寫：「他付錢從不找零。」", "「別把鄰居賣給他。」", "「昨天這裡還有第四十頁。」", "「上一位借書人什麼都回答。」"] },
  ],
};
