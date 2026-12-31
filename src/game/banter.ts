// What Mr. Jimmy, Ms. Lang and Brother Khalid say when no model can be reached.
// Each listens for the subject, looks around the shop as it is this second, and
// answers in their own manner. Talk only: nothing here moves a customer, a coin
// or a book. (Orders are still read by the rules in people.ts.)
import type { Pair } from "./i18n";
import { note, recall } from "./memory";
import { NAMES, STAFF_IDS, TASK_SAYS, type StaffId } from "./people";
import { clock, inLine, present, CLOSE, PIGEONS, type Shop } from "./shop";
import { FESTIVAL_NAME, festivalsNow, nadirDate } from "./nadir";
import { BOOK_ORDER, bookTitle, channelSays, theBook } from "./world";

type Voices = Record<StaffId, Pair[]>;
/** What has already been said in this round of a team talk. */
export type Said = { id: StaffId; topic: string };

const used = new Map<string, Set<string>>();
/** One of the lines, not repeating until all have had a turn. */
function pick(key: string, list: readonly string[][]): Pair {
  const seen = used.get(key) ?? new Set<string>();
  let fresh = list.filter((l) => !seen.has(l[0]));
  if (!fresh.length) {
    seen.clear();
    fresh = [...list];
  }
  const line = fresh[Math.floor(Math.random() * fresh.length)];
  seen.add(line[0]);
  used.set(key, seen);
  return line as Pair;
}
const join = (a: Pair, b: Pair): Pair => [`${a[0]} ${b[0]}`, `${a[1]}${b[1]}`];

// ---------------------------------------------------------------- subjects
const TOPICS: [string, RegExp][] = [
  ["name-tell", /\b(my name is|call me|i am called)\b|我叫|叫我/],
  ["name-ask", /what('s| is) my name|do you (know|remember) my name|我叫什麼|我的名字/],
  ["teach", /\b(remember (that|this)?|from now on|always|never|don't forget|the rule is|let me teach|you should|please (always|don't))\b|記住|以後|記得|別忘|規矩是|教你/],
  ["recall", /what (do|did) you remember|do you remember|what have i (told|taught)|你記得|還記得|我教過|我說過/],
  ["where", /where('s| is| are)\b(?!.*\b(you|everyone|the team)\b).*(librar|book|shel|abacus|map|typewriter|drawing|chess|ledger|counter|pigeon|post ?man|bell|telephone|phone|cat|plant|bench|desk|door|stair|till)|(藏書架|書櫃|算盤|地圖|打字機|繪圖桌|棋盤|帳簿|櫃台|鴿|郵差|電話|貓|盆栽|長椅|門|樓梯|錢櫃)[^，。]{0,4}在(哪|那裡嗎)/],
  ["mind", /\bmind slots?\b|\bremember button\b|心智/],
  ["backpack", /backpack|背包/],
  ["catalogue", /catalog|card drawer|目錄/],
  ["hire", /\b(hire|hiring|apprentice|archivist|pigeon keeper|town crier)\b|僱|學徒|檔案員|養鴿人|報子/],
  ["lender", /knowledge lender|what is this (place|shop)|what do we (do|sell)|知識行(?!員)|我們是做什麼|這是什麼店/],
  ["sorry", /sorry|apologi[sz]e|my fault|forgive|對不起|抱歉|不好意思|原諒/],
  ["insult", /stupid|idiot|useless|lazy|fire you|shut up|hate you|dumb|笨|蠢|沒用|懶|閉嘴|開除|討厭/],
  ["thanks", /thank|good (job|work)|well done|proud of you|謝|做得好|辛苦|厲害|很棒/],
  ["intro", /who are you|introduce|about yourself|your (job|role)|what can you do|你是誰|介紹|你會什麼|能做什麼/],
  ["bye", /\b(bye|good ?night|see you|that's all)\b|再見|晚安|拜拜|收工/],
  ["grey", /gr[ae]y|coat|strange|weird|mystery|secret|blank page|灰|大衣|奇怪|秘密|空白/],
  ["jimmy", /jimmy|吉米/],
  ["lang", /\blang\b|郎/],
  ["khalid", /khalid|哈立德/],
  ["queue", /customer|queue|counter|who('s| is) (here|waiting)|waiting|telephone|phone|客|排隊|櫃台|電話|誰在等/],
  ["postman", /post ?man|upstairs|emergenc|fire\b|raid|police|legal|lawyer|郵差|樓上|火|搜查|法律|律師/],
  ["money", /money|till|rent|wage|salary|pay\b|price|profit|ledger|n\$|錢|房租|工錢|薪|帳|賺|價/],
  ["rivals", /rival|bright|arcade|tsang|reputation|competit|同行|對手|明氏|答案機|老曾|名望|口碑/],
  ["add", /addition|\badd(ing)?\b|\bplus\b|\bsums?\b|\d\s*\+\s*\d|加法|相加|加起來|\d\s*加/],
  ["sub", /subtract|\bminus\b|\d\s*[-−]\s*\d|減法|相減|\d\s*減/],
  ["mul", /multipl|\btimes\b|\d\s*[×*x]\s*\d|乘法|相乘|\d\s*乘/],
  ["div", /divi[sd]|\d\s*[÷/]\s*\d|除法|平分|\d\s*除/],
  ["bases", /binary|hex|octal|number base|bases book|base[- ]?\d|進位/],
  ["formats", /roman|scientific|engineering|percent|number format|formats book|羅馬|百分|記數|科學記/],
  ["units", /unit|convert|\b(cm|km|kg|inch|inches|feet|ft|miles?|lb)\b|單位|換算|公里|公分|英寸|英里/],
  ["wiki", /wiki|almanac|百科/],
  ["map", /\bmap\b|gas station|station|museum|hospital|harbour|market|bakery|district|地圖|加油站|車站|醫院|港口|夜市|麵包/],
  ["abacus", /abacus|bead|算盤|算珠/],
  ["typewriter", /typewriter|\btyped\b|\bsheets?\b|\bpaper\b|\bslip\b|backpack|打字|字條|紙|背包/],
  ["drawer", /\bdraw(ing)?\b|sketch|picture|畫|繪|素描/],
  ["chess", /\b(chess|game)\b|棋/],
  ["pigeon", /pigeon|buttercup|\bbirds?\b|鴿|鳥/],
  ["books", /book|library|shelf|shelves|書|藏書/],
  ["cat", /\bcat\b|kitty|貓/],
  ["food", /\b(tea|coffee|lunch|dinner|breakfast|hungry|eat|eating|food)\b|茶|咖啡|午飯|晚飯|早餐|餓|吃/],
  ["plan", /\b(plan|plans|planning|team|today|strategy|improve|meeting|idea|goal|we should|let's)\b|計劃|打算|團隊|今天|改進|開會|想法|目標|我們/],
  ["time", /what time|the date|what day|festival|holiday|幾點|時間|日期|節日|幾號/],
  ["how", /how are (you|things|we)|how('s| is) (it|everyone|everybody)|you ok|alright|\bfeel(ing)?\b|\btired\b|你好嗎|大家好嗎|還好嗎|怎麼樣|累/],
  ["doing", /what (are|were) (you|u)( all| guys)? (doing|up to)|where are you|busy|忙|在(做|幹)什麼|做什麼呢/],
  ["joke", /joke|funny|laugh|笑話|好笑/],
  ["greet", /^(hi|hello|hey|yo|good (morning|day|afternoon|evening)|morning)\b|^(你好|您好|大家好|早安|早上好|午安|嗨|哈囉)/],
  ["desk", /\b(desk|table|seat|chair)s?\b|桌|座位|椅/],
  ["yes", /^(yes|yeah|yep|sure|ok|okay|agreed|exactly|right|correct|好|對|沒錯|可以|是的|同意)[.!。！]?$/],
  ["no", /^(no|nope|wrong|not really|不|不是|不對|沒有)[.!。！]?$/],
];
const CALLED: Record<StaffId, string> = { jimmy: "(?:mr\\.? )?jimmy|吉米(?:先生)?", lang: "(?:ms\\.? )?lang|郎女士", khalid: "(?:brother )?khalid|哈立德(?:兄弟)?" };
const ANY_NAME = Object.values(CALLED).join("|");
/** The part of what was said that is meant for `who`: the sentence that calls
 *  their name, with the calling itself taken off so the subject can be heard. */
export function meantFor(raw: string, who?: StaffId) {
  const parts = raw.split(/(?<=[?？!！。]|(?<!\b(?:mr|ms))\.\s)/i).map((p) => p.trim()).filter(Boolean);
  const mine = who && parts.find((p) => new RegExp(`^(?:${CALLED[who]})\\s*[,，:：]|[,，]\\s*(?:${CALLED[who]})\\s*[?？!！.。]?$`, "i").test(p));
  const text = mine || raw;
  const bare = text.replace(new RegExp(`^(?:${ANY_NAME})\\s*[,，:：]\\s*|[,，]\\s*(?:${ANY_NAME})(?=\\s*[?？!！.。]?$)`, "gi"), "").trim();
  return bare || text;
}
export const topicOf = (raw: string) => {
  const t = raw.toLowerCase().normalize("NFKC").replace(/(mr|ms)\./g, "$1").trim();
  return TOPICS.find(([, re]) => re.test(t))?.[0] ?? "other";
};

/** Where things stand in the room, as it is drawn. */
const SPOTS_SAID: [RegExp, Pair][] = [
  [/abacus|算盤/, ["The abacus is on the third little table, between the drawing desk and the chess board.", "算盤在第三張小桌上，繪圖桌和棋盤中間。"]],
  [/map|地圖/, ["The city map hangs in its walnut frame on the back wall, between the bookcases and the pigeons' window.", "城市地圖掛在後牆胡桃木框裡，書櫃和鴿子窗之間。"]],
  [/typewriter|打字機/, ["The typewriter is on the first little table, in front of the bookcases.", "打字機在書櫃前第一張小桌上。"]],
  [/drawing|繪圖桌/, ["The drawing desk is the second little table, right beside the typewriter.", "繪圖桌是第二張小桌，就在打字機旁邊。"]],
  [/chess|棋盤/, ["The chess board is on the fourth little table, towards the ledger.", "棋盤在第四張小桌上，靠近帳簿那邊。"]],
  [/ledger|帳簿/, ["The ledger is open on its lectern by the foot of the stairs.", "帳簿攤在樓梯口的帳簿台上。"]],
  [/pigeon|鴿/, ["The Query Pigeons perch at their window, right of the city map.", "查詢信鴿停在城市地圖右邊的窗口。"]],
  [/post ?man|郵差|stair|樓梯/, ["Up the stairs on the right. The POSTman sits at his desk up there.", "右邊樓梯上去，郵差就坐在樓上那張桌子。"]],
  [/librar|book|shel|藏書架|書櫃/, ["The library is the four bookcases along the back wall, on the left.", "藏書架就是後牆左邊那四座書櫃。"]],
  [/counter|bell|till|櫃台|錢櫃/, ["The counter is in the middle at the front, on the red rug, with the bell, the store telephone and the till.", "櫃台在前面正中的紅地毯上，有鈴、店裡的電話和錢櫃。"]],
  [/\bcat\b|貓/, ["The cat is pacing the floor somewhere. It keeps its own hours.", "貓在地板上踱步呢。牠有自己的作息。"]],
  [/plant|盆栽/, ["The potted plant is by the left wall, under the first bookcase.", "盆栽在左牆邊，第一座書櫃旁。"]],
  [/bench|長椅/, ["The bench is at the front right, near Ms. Lang's desk.", "長椅在右前方，郎女士桌子附近。"]],
  [/door|門/, ["The street door is on the left wall, by Mr. Jimmy's desk.", "大門在左牆，吉米先生桌子旁邊。"]],
  [/telephone|phone|電話/, ["The store telephone is on the counter. Mr. Jimmy and Ms. Lang have telephones on their desks too.", "店裡的電話在櫃台上。吉米先生和郎女士桌上也各有一部。"]],
  [/desk|桌/, ["Mr. Jimmy's desk is front left, Brother Khalid's beside it, Ms. Lang's front right.", "吉米先生的桌子在左前方，哈立德兄弟在他旁邊，郎女士在右前方。"]],
];

/** Subjects that could give a proctored paper away. */
const CRIB = new Set(["add", "sub", "mul", "div", "bases", "formats", "units", "wiki", "map", "abacus", "books"]);

// ---------------------------------------------------------------- the lines
export const BOOK_USE: Record<string, Pair> = {
  add: ["sums that put numbers together", "把數目加起來的題"],
  sub: ["what is left over after taking some away", "拿走之後剩多少的題"],
  mul: ["so many crates of so many each", "幾箱、每箱幾個的題"],
  div: ["sharing a total out fairly", "把總數平分的題"],
  units: ["turning one measure into another", "單位換算"],
  bases: ["binary, octal, hexadecimal and the other bases", "二進位、八進位、十六進位等"],
  formats: ["Roman, scientific, percentage and other ways to write a number", "羅馬數字、科學記數、百分比等寫法"],
  wiki: ["facts about Nadir, nature, the calendar and the shop itself", "納迪爾、自然、曆法和本店的知識"],
};

function bookLine(s: Shop, who: StaffId, b: (typeof BOOK_ORDER)[number]): Pair {
  const title = theBook(b);
  const holder = STAFF_IDS.find((id) => s.staff[id].book === b);
  const where: Pair = holder === who
    ? ["I have it open right now.", "現在就在我手上。"]
    : holder
      ? [`${NAMES[holder][0]} has it just now.`, `現在在${NAMES[holder][1]}手上。`]
      : ["It's on the shelf in the library.", "它在藏書架上。"];
  const use = BOOK_USE[b];
  const lead: Voices = {
    jimmy: [[`That's ${title[0]}, boss: ${use[0]}.`, `那是${title[1]}的活兒，老闆：${use[1]}。`], [`For ${use[0]}? ${bookTitle(b)[0]}, every time.`, `${use[1]}？認準${title[1]}就對了。`]],
    lang: [[`You want ${title[0]}. It covers ${use[0]}.`, `你要的是${title[1]}，管的是${use[1]}。`], [`${bookTitle(b)[0]}. Read the entry, then read it again.`, `${title[1]}。看完一遍，再看一遍。`]],
    khalid: [[`I believe ${title[0]} is for ${use[0]}. Am I right?`, `我想${title[1]}是用來查${use[1]}的，對嗎？`], [`${bookTitle(b)[0]}! I practised with it: ${use[0]}.`, `${title[1]}！我練習過：${use[1]}。`]],
  };
  return join(pick(`${who}:${b}`, lead[who]), where);
}

function queueLine(s: Shop, who: StaffId): Pair {
  if (s.mode === "mingle") {
    return pick(`${who}:queue`, {
      jimmy: [["No customers on a free day, boss. Just us, the cat and the counter.", "休息日沒客人，老闆。就我們、貓，還有櫃台。"], ["Counter's quiet. Even the store telephone's having a lie-in.", "櫃台靜悄悄，連店裡的電話都在賴床。"]],
      lang: [["It is MINGLE. The counter is closed and I intend to enjoy it.", "今天是閒聚。櫃台不開，我打算好好享受。"], ["No queue today. A good day to tidy the Knowledge Books.", "今天不用排隊。正好整理知識之書。"]],
      khalid: [["Nobody at the counter today. Could we practise? You be the customer!", "今天櫃台沒人。我們可以練習嗎？你當客人！"], ["No customers yet... I keep listening for the telephone anyway.", "還沒有客人……可我還是一直聽著電話。"]],
    }[who]);
  }
  const here = present(s);
  if (!here.length) return pick(`${who}:empty`, [["Nobody in just now. The door's quiet.", "眼下沒人，門口很安靜。"], ["The counter is empty for the moment.", "櫃台暫時空著。"]]);
  const c = inLine(s)[0] ?? here[0];
  const way = channelSays(c);
  const count: Pair = [`${here.length} waiting.`, `有 ${here.length} 位在等。`];
  const line: Voices = {
    jimmy: [[`${c.name[0]} is ${way[0]}, worth N$ ${c.q.price}. Don't let 'em walk!`, `${c.name[1]}${way[1]}，值 N$ ${c.q.price}。別讓人跑了！`]],
    lang: [[`${c.name[0]}, ${way[0]}. Serve them before ${clock(c.leave)} and not carelessly.`, `${c.name[1]}，${way[1]}。${clock(c.leave)} 前招呼好，別馬虎。`]],
    khalid: [[`${c.name[0]} is ${way[0]}. I feel a little nervous for them.`, `${c.name[1]}${way[1]}。我替他們有點緊張。`]],
  };
  return join(count, pick(`${who}:q`, line[who]));
}

function doingLine(s: Shop, who: StaffId): Pair {
  const w = s.staff[who];
  const b = w.book;
  const at: Pair = [`I'm ${TASK_SAYS[w.task][0]}${b ? ` with ${theBook(b)[0]}` : ""}.`, `我正在${TASK_SAYS[w.task][1]}${b ? `（${bookTitle(b)[1]}）` : ""}。`];
  return join(at, pick(`${who}:doing`, {
    jimmy: [["Kettle's nearly there too.", "水也快燒開了。"], ["Say the word and I'm yours.", "你一句話，我就來。"]],
    lang: [["It does not require supervision.", "不需要監督。"], ["Was there something you needed?", "你有事要我做嗎？"]],
    khalid: [["Is that what I should be doing?", "我這樣做對嗎？"], ["I am trying to learn where everything lives.", "我正努力記住每樣東西放在哪裡。"]],
  }[who]));
}

function moneyLine(s: Shop, who: StaffId): Pair {
  return pick(`${who}:money`, {
    jimmy: [[`Till's at N$ ${s.money}. Rent and wages come out at closing, so let's sell something clever.`, `錢櫃裡有 N$ ${s.money}。打烊要交房租和工錢，得賣點聰明的。`], [`N$ ${s.money}! I'd kiss the ledger, but Ms. Lang is watching.`, `N$ ${s.money}！我想親一下帳簿，可是郎女士盯著呢。`]],
    lang: [[`N$ ${s.money} in the till. The ledger on the lectern does not flatter anyone.`, `錢櫃 N$ ${s.money}。帳簿台上那本帳不會說好話。`], [`We have N$ ${s.money}. Spend it as though the rent were tonight. It is.`, `我們有 N$ ${s.money}。花的時候當今晚就要交租——確實如此。`]],
    khalid: [[`The till says N$ ${s.money}. Is that enough for the rent? I want to help make sure.`, `錢櫃顯示 N$ ${s.money}。夠交租嗎？我想幫忙確保夠。`], [`N$ ${s.money}. A question pays from N$ 1 to N$ 20, yes? I wrote that down.`, `N$ ${s.money}。一條問題收 N$ 1 到 N$ 20，對嗎？我記下來了。`]],
  }[who]);
}

const SIMPLE: Record<string, Voices> = {
  mind: {
    jimmy: [["Your eight Mind slots, boss. Pick the words, hit REMEMBER, and they stay put. Wish I had eight.", "你那八格心智啊，老闆。點好字、按「記憶」，就留住啦。我要是也有八格就好了。"]],
    lang: [["The Mind holds eight slots. REMEMBER what you pick, mark a slot to use it, FORGET the rest.", "心智有八格。選了字就「記憶」，要用就標記，其餘「遺忘」。"]],
    khalid: [["The Mind slots! I pick words from the page and REMEMBER them. I wish my own head had a FORGET button.", "心智格！從書頁點字，然後「記憶」。我真希望自己腦袋也有「遺忘」鍵。"]],
  },
  backpack: {
    jimmy: [["Backpack takes six sheets, typed or drawn. Don't lose a customer's answer in there.", "背包裝得下六張紙，打的畫的都行。別把客人的答案埋在裡面喔。"]],
    lang: [["Your backpack holds six sheets. Hand one over at the counter, or rip it up.", "你的背包能放六張紙。到櫃台遞出去，或者撕掉。"]],
    khalid: [["Typed sheets and sketches wait in your backpack until you hand them over, yes? Six at most.", "打字稿和素描紙先放背包，遞出去才算，對嗎？最多六張。"]],
  },
  catalogue: {
    jimmy: [["The card catalogue? Pull it out and the whole Lender's in there. Saves your legs.", "目錄櫃？拉出來，整間知識行都在裡面。省腳力。"]],
    lang: [["The card catalogue reaches every desk and shelf. Walking there is still good manners.", "目錄櫃能到每張桌、每個架。不過親自走過去，仍是禮貌。"]],
    khalid: [["I like the card catalogue. When I get lost between the desks, it knows where everything is.", "我喜歡目錄櫃。我在桌子之間迷路時，它知道每樣東西在哪。"]],
  },
  hire: {
    jimmy: [["Hired help's in the ledger: Apprentice, Archivist, Pigeon Keeper, Town Crier. Every one wants wages.", "僱人要翻帳簿：學徒、檔案員、養鴿人、街頭報子。個個都要工錢。"]],
    lang: [["The ledger lists who may be hired. Count the wages against the rent before you sign.", "帳簿上列了可僱的人手。簽之前，先把工錢跟房租算清楚。"]],
    khalid: [["If we hire an Apprentice, is he newer than me? The ledger on the lectern says who we can have.", "如果僱了學徒，他是不是比我更新？帳簿台上寫著可以僱誰。"]],
  },
  lender: {
    jimmy: [["A Knowledge Lender, boss! Folk bring a question, we find it in the Knowledge Books, they pay N$. Lovely trade.", "知識行嘛老闆！客人帶問題來，我們翻知識之書找答案，收 N$。好生意。"]],
    lang: [["This is a Knowledge Lender. We lend what we can read correctly, and we may refuse the rest.", "這裡是知識行。查得準的才借出去，其餘可以拒絕。"]],
    khalid: [["It is a Knowledge Lender. I am still amazed people pay us to open a book carefully.", "這是知識行。客人付錢請我們仔細翻書，我到現在還覺得很神奇。"]],
  },
  intro: {
    jimmy: [["Jimmy. Lender, pigeon fancier, finest tea in the Lender. I can look things up, take the counter, or send a Query Pigeon.", "吉米。知識行員、愛鴿人、本行泡茶第一。查書、看櫃台、放查詢信鴿，我都行。"]],
    lang: [["Lang. Lender. I research in the Knowledge Books, mind the counter, send queries, and dislike repeating myself.", "敝姓郎，知識行員。查知識之書、看櫃台、寄查詢都做。不喜歡重複自己。"]],
    khalid: [["I am Brother Khalid, the newest lender. That is my desk with the study pile. I can try the books, but please check my work!", "我是哈立德兄弟，最新來的知識行員。那張堆著書的就是我的桌子。我可以試著查書，但請幫我覆核！"]],
  },
  how: {
    jimmy: [["Grand, boss! Tea's hot and the chair only squeaks a bit.", "好得很，老闆！茶是熱的，椅子只叫一點點。"], ["Can't grumble. Well, I can, but I'm on the clock.", "沒得抱怨。其實有，可我在上班。"]],
    lang: [["Adequately well. My desk is in order, which is most of it.", "尚可。桌面整齊，就算好了大半。"], ["Composed. And you? You look as though you counted the rent twice.", "還算平靜。你呢？看起來房租數了兩遍。"]],
    khalid: [["Alhamdulillah, well! A little nervous. How are you, truly?", "感謝真主，很好！就是有點緊張。你呢，真的好嗎？"], ["Better each day. Yesterday I shelved a book the right way up.", "一天比一天好。昨天我把書放正了。"]],
  },
  greet: {
    jimmy: [["Hiya, boss! Pull up a stool. Well, we haven't got a stool.", "老闆好！拉張凳子坐。噢，我們沒凳子。"], ["Morning! Or whatever it is. Good to see you.", "早！管它是什麼時候。見到你真好。"]],
    lang: [["Good day.", "你好。"], ["Good day, partner. I trust you wiped your feet.", "你好，夥伴。相信你擦過鞋了。"]],
    khalid: [["Peace be upon you! I saved you the good light by my desk.", "願你平安！我桌邊光線好的位置留給你。"], ["Hello, boss! I was hoping you would come by.", "老闆好！我正盼著你過來。"]],
  },
  thanks: {
    jimmy: [["Ha! Put it in my wages.", "哈！加到工錢裡就好。"], ["Aw, stop. No, carry on.", "哎，別說了。不，繼續說。"]],
    lang: [["You are welcome.", "不客氣。"], ["Noted, and not unwelcome.", "收到了，聽著也不壞。"]],
    khalid: [["Truly? Thank you! I will try to deserve it again tomorrow.", "真的嗎？謝謝！明天我會繼續努力。"], ["You are kind to me. It helps very much.", "你對我真好，這很有幫助。"]],
  },
  sorry: {
    jimmy: [["Aw, already forgotten. Mostly.", "哎呀，早忘了。大半忘了。"]],
    lang: [["Noted. Do not make a habit of needing to say it.", "知道了。別讓道歉變成習慣。"]],
    khalid: [["There is nothing to forgive. Shall we carry on?", "沒什麼要原諒的。我們繼續吧？"]],
  },
  insult: {
    jimmy: [["Oi. I've feelings under this waistcoat, you know.", "喂。我這背心底下也是有感情的。"]],
    lang: [["You will not speak to any of us that way.", "請不要這樣跟我們任何人說話。"]],
    khalid: [["...I will try harder. It would help me if you showed me how.", "……我會更努力。如果你能示範給我看就好了。"]],
  },
  bye: {
    jimmy: [["Mind how you go! I'll keep the kettle honest.", "慢走！水壺我看著。"]],
    lang: [["Good evening. Shut the library properly.", "晚安。藏書架要收好。"]],
    khalid: [["Go in peace, boss. I will tidy my study pile.", "一路平安，老闆。我把桌上的書理好。"]],
  },
  grey: {
    jimmy: [["Grey coat? He tipped me a coin with tomorrow's date on it.", "灰大衣？他打賞我一枚刻著明天日期的硬幣。"], ["Don't ask me about the blank page in the WIKI. I didn't write on it. I think.", "別問我百科裡那張空白頁。不是我寫的。大概。"]],
    lang: [["Some questions look back at you. I would leave that one alone.", "有些問題會回望你。那一個就別碰了。"], ["Pages in the Knowledge Books have been changing. I will say no more at the counter.", "知識之書有些頁面在變。在櫃台邊我不多說。"]],
    khalid: [["The man in the grey coat smiled at me. I did not like how long it lasted.", "那位穿灰大衣的男人對我笑。笑得太久了，我不喜歡。"], ["May a lender refuse him? I think we may... may we not?", "知識行員可以拒絕他嗎？我想可以吧……可以嗎？"]],
  },
  abacus: {
    jimmy: [["The abacus? Beads don't lie, only my thumbs do.", "算盤？算珠不會騙人，會騙人的是我的拇指。"]],
    lang: [["The abacus is on the middle table. Slide the beads deliberately; it has a fraction side.", "算盤在中間那張桌上。撥珠要穩；它有小數那一邊。"]],
    khalid: [["I practise on the abacus when nobody is looking. The two pale beads help me count fives.", "沒人看時我就練算盤。那兩顆淺色珠子幫我數五。"]],
  },
  typewriter: {
    jimmy: [["Type it up, keep the sheet in your backpack, hand it over. Customers love a typed sheet.", "打出來，收進背包，遞過去。客人最愛打字稿。"]],
    lang: [["The typewriter makes a typed sheet. It goes in your backpack until you hand it to someone.", "打字機打出打字稿，先放背包，再遞給人。"]],
    khalid: [["The typewriter clacks so nicely. A slip from a customer, I answer with a typed sheet, yes?", "打字機的聲音真好聽。客人遞字條，我們就回打字稿，對嗎？"]],
  },
  drawer: {
    jimmy: [["Drawing desk's next to the typewriter. I draw a cracking pigeon. Looks like a teapot.", "繪圖桌就在打字機旁。我畫鴿子一絕，像個茶壺。"]],
    lang: [["If a customer asks for a picture, use the drawing desk. They do look.", "客人要畫，就用繪圖桌。他們真的會看。"]],
    khalid: [["May I try the drawing desk? I can draw a very serious cat.", "我可以試試繪圖桌嗎？我會畫一隻很嚴肅的貓。"]],
  },
  chess: {
    jimmy: [["Chess? Ms. Lang takes my queen before my tea's cool.", "下棋？茶還沒涼，郎女士就吃掉我的后了。"]],
    lang: [["Sit at the chess board whenever you like. I will not let you win.", "想下棋隨時坐到棋盤前。我不會讓你。"]],
    khalid: [["Ms. Lang is teaching me chess. So far she is teaching me to lose politely.", "郎女士在教我下棋。到目前為止，她教會我怎麼有禮貌地輸。"]],
  },
  cat: {
    jimmy: [["The cat's on the payroll in my heart. Not in your ledger, don't worry.", "貓在我心裡是有工錢的。不在你帳簿上，放心。"]],
    lang: [["The cat paces the front of the shop. It has never once asked a question. I respect that.", "那貓在店裡來回踱步，從不問問題。我敬重它。"]],
    khalid: [["The cat walks past my desk every little while. I say salaam. It does not reply.", "貓時不時走過我桌前。我向牠問安，牠不理我。"]],
  },
  food: {
    jimmy: [["Tea! Now you're talking. Lotus Bakery does a bun worth leaving the counter for.", "茶！這話我愛聽。蓮花麵包店的包子值得我離開櫃台。"]],
    lang: [["Tea, not at the desk where the Knowledge Books are open.", "喝茶可以，別在攤著知識之書的桌上。"]],
    khalid: [["I brought dates to share. Please, take one before Mr. Jimmy finds them.", "我帶了椰棗來分。趁吉米先生沒發現，先拿一顆。"]],
  },
  joke: {
    jimmy: [["Why did the Query Pigeon come back empty? Asked for the fare both ways. ...No? Suit yourself.", "查詢信鴿為什麼空手回來？牠收了來回路費。……不好笑？隨你。"]],
    lang: [["A man asked the abacus for its opinion. It said it could count on him. I did not laugh either.", "有人問算盤有什麼看法。它說「靠你撥弄」。我也沒笑。"]],
    khalid: [["What did one bookcase say to the other? ...I have not finished learning this joke.", "一個書架對另一個書架說什麼？……這笑話我還沒學完。"]],
  },
  desk: {
    jimmy: [["Mine's the one on the left, with the telephone and the amber lamp. Crumbs are load-bearing.", "左邊那張是我的，有電話和琥珀色的燈。餅屑是承重結構。"]],
    lang: [["My desk is on the right: green lamp, red telephone, nothing out of place. Keep it so.", "右邊那張是我的：綠燈、紅電話，一絲不亂。請保持。"]],
    khalid: [["I have my own desk now, beside Mr. Jimmy's, with my study books on it. I am very proud.", "我現在有自己的桌子了，在吉米先生旁邊，上面放著我的功課書。我很自豪。"]],
  },
  yes: {
    jimmy: [["Lovely. That's settled, then.", "好嘞，那就這麼定了。"], ["Knew you'd see it my way.", "就知道你跟我想的一樣。"]],
    lang: [["Good.", "好。"], ["Then we are agreed.", "那就說定了。"]],
    khalid: [["Good! I am glad I understood.", "太好了！我很高興我聽懂了。"], ["Alright. I will do it that way.", "好的，我就這樣做。"]],
  },
  no: {
    jimmy: [["Fair dos. You're the boss.", "行，你是老闆。"], ["No? Shame. It was one of my better ones.", "不行？可惜，這算我的好主意了。"]],
    lang: [["Very well. Then say what you do mean.", "好。那就說清楚你的意思。"]],
    khalid: [["Oh. Then would you show me the right way?", "噢。那可以教我正確的做法嗎？"]],
  },
  plan: {
    jimmy: [["My plan: kettle on, pigeons fed, and nobody sells the neighbours' addresses. Yours?", "我的打算：燒水、餵鴿、誰也別賣鄰居住址。你呢？"], ["I'll work the telephone if someone else does the long sums. Deal?", "長算式有人包，我就包電話。成交？"]],
    lang: [["Before we open again: check the Knowledge Book, then answer, with the unit. In that order.", "再開門之前：先查知識之書，再作答，寫上單位。按這個順序。"], ["I propose we each know which book the others are holding. It saves quarrels.", "我提議彼此留意誰拿著哪本書，省得爭。"]],
    khalid: [["Could we practise unit questions together? I still hesitate at the Standard Units Book.", "我們能一起練單位換算嗎？翻《標準單位之書》我還是會猶豫。"], ["I would like to learn when to say no to a customer. Will you teach me?", "我想學什麼時候該拒絕客人。可以教我嗎？"]],
  },
  other: {
    jimmy: [["Could be, boss. Could be. Is that a counter thing or a tea thing?", "也許吧，老闆。也許。這算櫃台的事，還是喝茶的事？"], ["Go on, I'm listening. The pigeons are too.", "說下去，我聽著。鴿子也聽著。"], ["Huh. Never thought of it that way. Tell me more?", "哦，沒這麼想過。多說點？"]],
    lang: [["I see. I do not necessarily agree. Continue.", "嗯。我未必同意。繼續。"], ["Is that an instruction or an opinion?", "這是指示，還是意見？"], ["Say what you need precisely and I will give you a precise answer.", "把你要什麼說準確，我就給你準確的答覆。"]],
    khalid: [["I am listening. Why do you think so?", "我在聽。你為什麼這樣想？"], ["I want to understand. Is it about the counter, or the books?", "我想弄明白。是櫃台的事，還是書的事？"], ["That is new to me. Will you explain it a little?", "這對我很新鮮。可以解釋一下嗎？"]],
  },
};

/** What one of them thinks of another. */
const OPINION: Record<StaffId, Record<StaffId, Pair>> = {
  jimmy: {
    jimmy: ["You rang? Jimmy, at your service.", "叫我？吉米在此。"],
    lang: ["Ms. Lang? Sharp as a paper cut. Don't tell her I said she's usually right.", "郎女士？鋒利得像紙割手。別告訴她我說她通常是對的。"],
    khalid: ["The new lad's all heart. Asks a hundred questions; about ninety are good ones.", "新來的小伙子很實在。一百個問題，大約九十個問得好。"],
  },
  lang: {
    jimmy: ["Mr. Jimmy is quick. Occasionally quicker than the arithmetic.", "吉米先生很快。有時比算術還快。"],
    lang: ["Yes? I am at my desk, where I can generally be found.", "什麼事？我在桌前，一向如此。"],
    khalid: ["Brother Khalid asks before he guesses. That is rarer than you think.", "哈立德兄弟不懂就問，不亂猜。這比你想的難得。"],
  },
  khalid: {
    jimmy: ["Mr. Jimmy is kind to me. He showed me the pigeons, and then his sandwiches.", "吉米先生對我很好。他帶我看鴿子，接著看他的三明治。"],
    lang: ["Ms. Lang frightens me a little, but she never lets me keep a mistake.", "郎女士讓我有點怕，可她從不讓我把錯誤留著。"],
    khalid: ["Yes, boss? I am here!", "是，老闆？我在！"],
  },
};

const AGREE: Record<StaffId, (name: Pair) => Pair> = {
  jimmy: (n) => [`What ${n[0]} said, mostly. And:`, `${n[1]}說得差不多了。另外：`],
  lang: (n) => [`To add to ${n[0]}:`, `補充${n[1]}的話：`],
  khalid: (n) => [`I listened to ${n[0]}. For my part:`, `我聽了${n[1]}的話。我的看法是：`],
};

/** Khalid's newest words were a question, so what you say now is teaching him. */
export const khalidAsked = (s: Shop) => {
  const last = s.talks.khalid?.cur;
  const mine = last?.who === "you" ? s.talks.khalid?.prev : last;
  return !!mine && mine.who === "them" && /[?？]/.test(mine.text[0]);
};

export function banter(s: Shop, who: StaffId, heard: string, prior: Said[] = [], answering = false): Pair {
  const raw = meantFor(heard, who);
  const t = raw.toLowerCase().normalize("NFKC").trim();
  const topic = topicOf(raw);
  const said = (line: Pair): Pair => {
    // the second and third to speak have heard the first
    const before = prior[prior.length - 1];
    if (before && before.id !== who && ["plan", "other", "how", "grey"].includes(topic) && Math.random() < 0.6) return join(AGREE[who](NAMES[before.id]), line);
    return line;
  };

  const place = (): Pair | null => {
    const spot = SPOTS_SAID.find(([re]) => re.test(t))?.[1];
    if (!spot) return null;
    return join(pick(`${who}:where`, {
      jimmy: [["Easy, boss.", "簡單啦老闆。"], ["Right there, look.", "喏，就在那兒。"]],
      lang: [["You walk past it daily.", "你每天都走過它。"], ["Pay attention.", "留神些。"]],
      khalid: [["Oh, I know this one!", "啊，這個我知道！"], ["I learned it on my first day.", "我第一天就記住了。"]],
    }[who]), spot);
  };
  if (who === "khalid" && answering && !["insult", "sorry", "thanks", "greet", "bye", "how", "doing"].includes(topic) && !/[?？]$/.test(t)) {
    note("khalid", `The boss taught me: ${raw.slice(0, 110)}`);
    return pick("khalid:learnt", [
      [`So: "${raw.slice(0, 60)}". I have written it in my notebook. Thank you!`, `所以是「${raw.slice(0, 40)}」。我記在筆記本上了。謝謝你！`],
      ["Ah, now I understand. I will try it at the counter.", "啊，現在懂了。我會在櫃台試試。"],
    ]);
  }
  if (s.mode === "quirky" && CRIB.has(topic)) {
    return pick(`${who}:quirky`, {
      jimmy: [["Proctored shift, boss. No shop talk, or they'll have our licence.", "監考班次啊，老闆。一句行話都不能說，不然牌照沒了。"]],
      lang: [["Not during a proctored shift. Ask me anything that is not an answer.", "監考期間不行。不涉及答案的事可以問。"]],
      khalid: [["I think I am not allowed to help with that today. I am sorry!", "我想今天不准幫這個忙。對不起！"]],
    }[who]);
  }
  switch (topic) {
    case "where": {
      const line = place();
      if (!line) break;
      return prior.some((p) => p.topic === "where")
        ? ({ jimmy: ["What they said. Follow your nose.", "跟他們說的一樣。照著走就是了。"], lang: ["As you were told.", "剛才已經告訴你了。"], khalid: ["Yes, that is where I saw it too.", "對，我也是在那裡看到的。"] }[who] as Pair)
        : line;
    }
    case "name-tell": {
      const name = /(?:my name is|call me|i am called)\s+([a-z][a-z'-]{0,20})/i.exec(raw)?.[1] ?? /(?:我叫|叫我)\s*([^\s，。！,.!]{1,8})/.exec(raw)?.[1];
      if (!name) break;
      note(who, `The boss's name is ${name}.`);
      return { jimmy: [`${name}! Grand name. I'll still call you boss.`, `${name}！好名字。不過我還是叫你老闆。`], lang: [`${name}. I shall remember it.`, `${name}。我記住了。`], khalid: [`It is good to know you, ${name}!`, `很高興認識你，${name}！`] }[who] as Pair;
    }
    case "name-ask": {
      const known = [...recall(who).notes].reverse().map((n) => /^The boss's name is (.+)\.$/.exec(n)?.[1]).find(Boolean);
      return known
        ? [`You're ${known}. ${who === "lang" ? "I said I would remember." : "Course I remember!"}`, `你是${known}。${who === "lang" ? "我說過會記住。" : "當然記得！"}`]
        : ["You have never told me. What shall I call you?", "你從沒告訴過我。我該怎麼稱呼你？"];
    }
    case "teach": {
      note(who, `The boss said: ${raw.slice(0, 120)}`);
      return pick(`${who}:teach`, {
        jimmy: [["Right you are. It's in the old noggin, next to the pigeon names.", "得令。記腦子裡了，就在鴿子名字旁邊。"]],
        lang: [["Noted. I do not need telling twice.", "記下了。不必說第二遍。"]],
        khalid: [["Yes! I have written it down and underlined it.", "是！我寫下來了，還畫了線。"]],
      }[who]);
    }
    case "recall": {
      const last = [...recall(who).notes].reverse().find((n) => /^The boss (said|taught me):/.test(n))?.replace(/^The boss (said|taught me):\s*/, "");
      return last
        ? [`You told me: "${last.slice(0, 90)}".`, `你跟我說過：「${last.slice(0, 60)}」。`]
        : ["Nothing to remember yet. Tell me something and begin it with \"remember\".", "還沒有要記的。跟我說事情時，用「記住」開頭吧。"];
    }
    case "jimmy":
    case "lang":
    case "khalid":
      // called by name, or asked about a colleague
      if (topic !== who) return OPINION[who][topic as StaffId];
      // the others are being asked about you, and you are sitting right there
      if (/think|about|覺得|怎麼看|how is/.test(t)) return pick(`${who}:self`, {
        jimmy: [["Go on, say it nicely. I'm sitting right here.", "說好聽點啊，我就坐在這裡。"]],
        lang: [["I shall pretend not to be listening.", "我就當沒聽見。"]],
        khalid: [["Oh! Should I step outside while you talk about me?", "啊！你們談我，我要不要先出去一下？"]],
      }[who]);
      return doingLine(s, who);
    case "add": case "sub": case "mul": case "div": case "units": case "bases": case "formats": case "wiki":
      // the first names the book and where it is; the rest need not say it all again
      if (prior.some((p) => p.topic === topic)) return pick(`${who}:second`, {
        jimmy: [["Same shelf I'd send you to, boss.", "我也會指你去翻那本，老闆。"]],
        lang: [["Agreed. Read it yourself before you sell the answer.", "同意。賣答案之前，自己看一遍。"]],
        khalid: [["I agree. May I watch while you open it?", "我也這麼想。你翻書時我可以在旁邊看嗎？"]],
      }[who]);
      return said(bookLine(s, who, topic as (typeof BOOK_ORDER)[number]));
    case "books": {
      const held = STAFF_IDS.filter((id) => s.staff[id].book);
      const holding: Pair = held.length
        ? [held.map((id) => `${NAMES[id][0]} has ${theBook(s.staff[id].book!)[0]}`).join("; ") + ".", held.map((id) => `${theBook(s.staff[id].book!)[1]}在${NAMES[id][1]}手上`).join("；") + "。"]
        : ["All of them are on the shelves.", "全部都在架上。"];
      return join(pick(`${who}:books`, {
        jimmy: [["Eight Knowledge Books: Addition, Subtraction, Multiplication, Division, Standard Units, Number Bases, Number Formats and the WIKI.", "八本知識之書：加、減、乘、除、標準單位、進位制、記數格式，還有百科。"]],
        lang: [["The library holds eight Knowledge Books. A book in a lender's hands cannot be opened.", "藏書架有八本知識之書。知識行員手上的書打不開。"]],
        khalid: [["I am learning the Knowledge Books: four for arithmetic, three Standard books, and the WIKI.", "我在學知識之書：四本算術、三本「標準」，還有百科。"]],
      }[who]), holding);
    }
    case "map":
      return pick(`${who}:map`, {
        jimmy: [["City map's in the walnut frame. Three gas stations: Cobalt, Amber and Jade. I get lost between all of them.", "城市地圖掛在胡桃木框裡。三個加油站：鈷藍、琥珀、翡翠。我在它們之間老迷路。"]],
        lang: [["Consult the city map. One block is 100 m, and you walk along the streets, not through them.", "查城市地圖。一格 100 m，沿街走，不是穿樓走。"]],
        khalid: [["The city map helps me. Your Lender is in the Spire, and north is up. I checked twice.", "城市地圖幫了我很多。本行在尖塔區，上方是北。我看了兩次。"]],
      }[who]);
    case "queue": return said(queueLine(s, who));
    case "doing": return doingLine(s, who);
    case "money": return said(moneyLine(s, who));
    case "rivals":
      return said(join([`Our name stands at ${s.rep}.`, `我們的名望是 ${s.rep}。`], pick(`${who}:rivals`, {
        jimmy: [["Bright's smile too much, the Arcade blinks too much, and old Tsang remembers everything.", "明氏笑太多，答案機樓閃太多，老曾什麼都記得。"]],
        lang: [["Bright & Daughters, the Answer Arcade and Old Tsang's Index compete for it. Wrong answers hand it to them.", "明氏父女行、答案機樓、老曾索引舖都在搶。答錯就是拱手送人。"]],
        khalid: [["Do customers go to Old Tsang's Index if we are slow? I will try to be quicker.", "如果我們慢了，客人會去老曾索引舖嗎？我會快一點。"]],
      }[who])));
    case "postman": {
      if (s.emergency) return ["There is trouble right now! Go to the POSTman upstairs, or telephone him. Tell him exactly what it is.", "現在出事了！快上樓找郵差，或打給他，說清楚是什麼事。"];
      return pick(`${who}:postman`, {
        jimmy: [["POSTman upstairs? Legal matters and emergencies only. I told him a joke once. Once.", "樓上的郵差？只管法律和緊急事。我跟他講過一次笑話。就一次。"]],
        lang: [["The POSTman hears law and emergencies. Nothing else, and no jokes.", "郵差只聽法律和緊急事。別的免談，更別開玩笑。"]],
        khalid: [["I went up the stairs to greet the POSTman. He stamped something at me.", "我上樓向郵差問好。他衝我蓋了個章。"]],
      }[who]);
    }
    case "pigeon": {
      const home = PIGEONS - s.pigeons.filter((p) => !p.a).length;
      return join(home === PIGEONS ? ["Both Query Pigeons are home.", "兩隻查詢信鴿都在家。"] : [`${home} of our ${PIGEONS} Query Pigeons are home.`, `兩隻查詢信鴿有 ${home} 隻在家。`], pick(`${who}:pigeon`, {
        jimmy: [["Buttercup's the clever one. Don't say that near the other.", "「奶油」最聰明。別在另一隻面前說。"]],
        lang: [["A pigeon costs a fare. Try the Knowledge Books first.", "放鴿子要付路費。先查知識之書。"]],
        khalid: [["I talk to them by the pigeons' window. Is that part of the job?", "我在鴿子的窗邊跟牠們說話。這算工作嗎？"]],
      }[who]));
    }
    case "time": {
      const day = nadirDate(s.day);
      const fest = festivalsNow(s.day).map((f) => FESTIVAL_NAME[f]);
      const hour: Pair = s.mode === "mingle" ? ["and it is a free day", "今天休息"] : [`the clock says ${clock(s.minutes)}, closing at ${clock(CLOSE)}`, `現在 ${clock(s.minutes)}，${clock(CLOSE)} 打烊`];
      const air: Pair = fest.length ? [` ${fest[0][0]} is in the air.`, `快到${fest[0][1]}了。`] : ["", ""];
      return [`It's ${day[0]}, ${hour[0]}.${air[0]}`, `今天是${day[1]}，${hour[1]}。${air[1]}`];
    }
    case "how":
      if (s.staff[who].mood < 0) return ["I have been better, since you ask.", "既然你問——不怎麼好。"];
      break;
  }
  const line = pick(`${who}:${topic}`, (SIMPLE[topic] ?? SIMPLE.other)[who]);
  if (topic === "other" && raw.length <= 40 && Math.random() < 0.35) {
    return said(join([`"${raw}"?`, `「${raw}」？`], line));
  }
  return said(line);
}
