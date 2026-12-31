// The Wiki book, now an almanac of Nadir. Facts only: working things out is the game.
import type { Lang } from "./i18n";

export type WikiPage = { title: string; body: string[] };

export const WIKI: Record<Lang, WikiPage[]> = {
  en: [
    { title: "THE LENDER", body: ["Serve customers from 08:00 to 18:00.", "The clock runs and people keep coming.", "A question earns N$ 1 to N$ 20.", "Any wording will do. Give the unit too.", "Rent and wages are paid each evening."] },
    { title: "CUSTOMERS", body: ["Answer by chat or typed sheet.", "Wrong answers leave them cross.", "They may ask what you meant.", "Some want drawings, and do look.", "Rival lenders visit. You may refuse."] },
    { title: "THE TEAM", body: ["Mr. Jimmy, Ms. Lang and Brother Khalid lend with you.", "Khalid is new. Teach him.", "MINGLE is a free day. They remember it.", "The POSTman hears law and emergencies only."] },
    { title: "BUTTONS", body: ["Move: arrows, WASD, swipe or tap.", "Press a word for the word alone, twice to keep its symbols.", "REMEMBER keeps picks. Tap a slot to mark.", "Press Esc to shut a panel.", "The clock runs as you read."] },
    { title: "SHORTCUTS", body: ["Buttons show their keys.", "1 counter, 2 library.", "3 typewriter, 4 drawing.", "5 abacus, 6 map, 7 chess.", "8 Jimmy, 9 \u2063Ms. Lang, 0 Khalid.", "P POSTman, G pigeons."] },
    { title: "MORE KEYS", body: ["L ledger, M team talk.", "B catalogue, N first in queue.", "X close shop, Y answer, J later.", "R remember, F forget.", "; puts keys on words.", "Typing? Hold Alt with the key."] },
    { title: "TYPING", body: ["Unit symbols turn bold by themselves.", "\u20631011101 becomes 1,011,101 after a space.", "Ctrl+U (Cmd+U) undoes the nearest styling.", "Press again for the one before.", "Settings and menus have no keys."] },
    { title: "NADIR", body: ["The Republic of Nadir is a city-state.", "It was founded by Ada Nadir.", "Its money is the Nadir Dollar, N$.", "The Lenders' Guild was formed in 1931.", "Nadir Year 1980 began on a Friday.", "POSTman: Positioned Ordinary Stationary Trustee."] },
    { title: "NATURE", body: ["Water freezes at 0 °C and boils at 100 °C.", "Mercury is the planet closest to the Sun.", "Jupiter is the largest planet.", "Spiders have 8 legs. Hens have 2. Goats have 4.", "Plants take in carbon dioxide.", "A kilogram of anything weighs the same as a kilogram of anything else."] },
    { title: "CALENDAR", body: ["April, June, September and November have 30 days.", "February has 28 days, and 29 in leap years.", "1980, Nadir reckoning, is not a leap year.", "The other months have 31 days."] },
    { title: "FESTIVALS", body: ["Deepavali is the festival of lights.", "Eid al-Fitr ends the fasting month of Ramadan.", "Christmas is on 25 December. Rudolph joins 8 other reindeer.", "Mid-Autumn is for mooncakes and lanterns.", "Chinese New Year opens a new zodiac year."] },
    { title: "ZODIAC", body: ["Nadir Year 1979: Horse.", "1980: Goat.", "1981: Monkey.", "1982: Rooster.", "1983: Dog.", "1984: Pig.", "1985: Rat. Then Ox, Tiger, Rabbit, Dragon, Snake."] },
    { title: "PASTIMES", body: ["A chessboard has 64 squares.", "A bishop stays on one colour.", "A violin has 4 strings.", "Radios speak but do not listen."] },
    { title: "MARGINS", body: ["Someone has pencilled: \"He pays in exact change.\"", "\"Do not sell him the neighbours.\"", "\"Page forty was here yesterday.\"", "\"The last borrower answered everything.\""] },
  ],
  zh: [
    { title: "知識行", body: ["每天 08:00 到 18:00 招呼客人。", "時鐘不停，客人不斷。", "一條問題收 N$ 1 到 N$ 20。", "措辭不拘，單位要寫。", "每晚結付房租和工錢。"] },
    { title: "客人", body: ["可打字回答或交打字稿。", "答錯客人會不高興。", "客人可能追問你的意思。", "有人要畫，他們真的會看。", "同行也會來。你可以拒絕。"] },
    { title: "團隊", body: ["吉米先生、郎女士、哈立德兄弟和你一起經營。", "哈立德是新人，請教他。", "「閒聚」是休息日，他們會記得。", "郵差只管法律和緊急事務。"] },
    { title: "按鍵", body: ["用方向鍵、WASD、滑動或點地板來移動。", "點一下詞語只取詞本身；快速點兩下會連同標點符號一起取。", "「記憶」保存所選的詞。點記憶格即可標記。", "按 Esc 收起面板。", "看書時時鐘照走。知識行員手上的書要等他們看完。"] },
    { title: "快捷鍵", body: ["按鈕上標着按鍵。", "1 櫃台、2 藏書架。", "3 打字機、4 繪圖桌。", "5 算盤、6 地圖、7 西洋棋。", "8 吉米、9 郎女士、0 哈立德。", "P 郵差、G 信鴿。"] },
    { title: "更多按鍵", body: ["L 帳簿、M 全體聊天。", "B 目錄櫃、N 隊首客人。", "X 打烊、Y 接聽、J 稍後。", "R 記憶、F 遺忘。", "按 ; 在詞語上顯示按鍵。", "打字時按住 Alt 再按。"] },
    { title: "打字", body: ["單位符號自動變粗體。", "\u20631011101 加空格後變成 1,011,101。", "Ctrl+U（Cmd+U）撤銷最近的樣式。", "再按撤銷前一個。", "設定和選單沒有快捷鍵。"] },
    { title: "納迪爾", body: ["納迪爾共和國是一個城邦。", "由艾達・納迪爾建立。", "貨幣是納迪爾元 N$。", "知識行公會成立於 1931 年。", "納迪爾紀年 1980 年從星期五開始。", "POSTman：定點平凡駐守受託人。"] },
    { title: "自然", body: ["水在 0 °C 結冰，100 °C 沸騰。", "水星離太陽最近。", "木星是最大的行星。", "蜘蛛有八條腿。雞有兩條。山羊有四條。", "植物吸收二氧化碳。", "一公斤的任何東西，和一公斤的另一樣一樣重。"] },
    { title: "曆法", body: ["四、六、九、十一月有 30 天。", "二月有 28 天，閏年 29 天。", "納迪爾紀年 1980 年不是閏年。", "其餘月份有 31 天。"] },
    { title: "節日", body: ["屠妖節又稱光明節。", "開齋節結束齋戒月。", "聖誕節在 12 月 25 日。魯道夫加上另外八隻馴鹿。", "中秋節吃月餅、提燈籠。", "農曆新年開啟新的生肖年。"] },
    { title: "生肖", body: ["納迪爾紀年 1979：馬。", "1980：羊。", "1981：猴。", "1982：雞。", "1983：狗。", "1984：豬。", "1985：鼠。其後是牛、虎、兔、龍、蛇。"] },
    { title: "消遣", body: ["西洋棋盤有 64 格。", "主教只走一種顏色。", "小提琴有四根弦。", "收音機只說話，不聽話。"] },
    { title: "頁邊", body: ["有人用鉛筆寫：「他付錢從不找零。」", "「別把鄰居賣給他。」", "「昨天這裡還有第四十頁。」", "「上一位借書人什麼都回答。」"] },
  ],
};
