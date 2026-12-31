// The people of the Lender: Mr. Jimmy, Ms. Lang, the POSTman upstairs, and the
// temperaments of those who come asking. Each has moods of their own, may say
// no, and gets on with things without being told.
import type { Pair } from "./i18n";
import type { Customer, Shop } from "./shop";
import { judge } from "./judge";
import type { Intent, PostReply } from "./minds";
import { askedBefore, markAsked } from "./memory";
import { any, int } from "./questions";
import { banter, khalidAsked } from "./banter";

export type StaffId = "jimmy" | "lang" | "khalid";
export type BookId = "add" | "sub" | "mul" | "div" | "units" | "bases" | "formats" | "wiki";
const BOOK_IDS: string[] = ["add", "sub", "mul", "div", "units", "bases", "formats", "wiki"];
export const STAFF_IDS: StaffId[] = ["jimmy", "lang", "khalid"];

export type Task = "desk" | "read" | "map" | "pigeon" | "counter" | "phone" | "tidy" | "stroll" | "odd";
export type Staff = {
  /** -3 (furious) to 3 (delighted). */
  mood: number;
  task: Task;
  /** Seconds left of what they are doing. */
  left: number;
  book: BookId | null;
  /** Whose question they are working on, and for whom. */
  job: { customer: number; for: "you" | "self" | "till" } | null;
};
export type Line = { n: number; who: "you" | "them"; text: Pair; paper?: boolean; /** Who spoke, where several may. */ name?: Pair };
export type Talk = { prev: Line | null; cur: Line | null };
export type Call = { from: StaffId | "store"; key: string; line: Pair; left: number };
export type Emergency = { kind: "fire" | "raid" | "legal"; left: number };

export const NAMES: Record<StaffId | "postman", Pair> = { jimmy: ["Mr. Jimmy", "吉米先生"], lang: ["Ms. Lang", "郎女士"], postman: ["POSTman", "郵差"], khalid: ["Brother Khalid", "哈立德兄弟"] };
export const ROLES: Record<StaffId | "postman", Pair> = {
  jimmy: ["Lender · warm, hasty, fond of money", "知識行員・熱心、毛躁、愛錢"],
  lang: ["Lender · exact, dry, keeps her own counsel", "知識行員・嚴謹、冷淡、自有主張"],
  khalid: ["New employee · eager, humble, full of questions", "新職員・熱心、謙虛、問題很多"],
  postman: ["Administrator · legal matters and emergencies only", "行政主管・只管法律事務和緊急情況"],
};
const HELLO: Record<StaffId | "postman", Pair> = {
  jimmy: ["Morning, boss! Say the word. Or don't, I'll find something to do.", "老闆早！有事吩咐。沒事我也會自己找事做。"],
  lang: ["Good morning. Ask properly and I may oblige.", "早安。好好地問，我或許會幫忙。"],
  khalid: ["Peace be upon you! I am new here. Will you show me how things are done?", "願你平安！我是新來的。可以教教我怎麼做嗎？"],
  postman: ["Administration. State your legal matter or your emergency. Nothing else.", "行政處。請說法律事務或緊急情況。其他免談。"],
};

export const newStaff = (): Record<StaffId, Staff> => ({
  jimmy: { mood: 1, task: "desk", left: 12, book: null, job: null },
  lang: { mood: 0, task: "desk", left: 20, book: null, job: null },
  khalid: { mood: 1, task: "desk", left: 8, book: null, job: null },
});

export function push(s: Shop, key: string, who: Line["who"], text: Pair, paper = false) {
  const t = s.talks[key] ?? { prev: null, cur: null };
  s.talks[key] = { prev: t.cur, cur: { n: s.nextId++, who, text, paper } };
}
export const talkOf = (s: Shop, key: string): Talk => {
  if (!s.talks[key] && (key === "jimmy" || key === "lang" || key === "khalid" || key === "postman")) push(s, key, "them", HELLO[key]);
  return s.talks[key] ?? { prev: null, cur: null };
};

/** Who has this book open, if anyone. */
export const readerOf = (s: Shop, book: string) => STAFF_IDS.find((id) => s.staff[id].book === book) ?? null;

const clamp = (n: number) => Math.max(-3, Math.min(3, n));
const set = (w: Staff, task: Task, left: number, book: BookId | null = null, job: Staff["job"] = null) => Object.assign(w, { task, left, book, job });
export const busy = (w: Staff) => !!w.job;
/** Dropped in the middle of a call: that telephone will ring again. */
const release = (s: Shop, id: StaffId) => {
  const c = s.queue.find((x) => x.id === s.staff[id].job?.customer);
  if (c && c.channel === id) c.rang = false;
};

// ---------------------------------------------------------------- reading intent
const has = (re: RegExp, t: string) => re.test(t);
const HELPME = /help|look (it|this|that|up)|find (out|it)|check|answer|solve|research|work (it|this) out|幫|查|找|解|答/;
const PIGEON = /pigeon|鴿/;
const SERVE = /counter|serve|customer|phone|take (this|the|over)|櫃台|招呼|客人|電話|接/;
const DROPBOOK = /put (it|the book|that) (down|back)|leave the book|stop reading|i need (the|that) book|return the book|放下|還書|別看/;
const SORRY = /sorry|apologi[sz]e|my fault|forgive|對不起|抱歉|不好意思|原諒/;
const THANKS = /thank|good (job|work)|well done|nice|great|謝|做得好|厲害|棒/;
const INSULT = /stupid|idiot|useless|lazy|fire you|shut up|hate|dumb|笨|蠢|沒用|懶|閉嘴|開除|討厭/;
const DOING = /what (are|were) you (doing|up to)|where (are|were) you|busy|你在(做|幹)|忙嗎/;
const GREET = /^(hi|hello|hey|good (morning|day|afternoon|evening)|你好|您好|早安|嗨|哈囉)/;
/** A question about something is talk, not an order: "who is at the counter?" moves nobody. */
const ASKING = /^(?!how about|why not|why don't)(who|what|which|where|how|why|when|is|are|did|tell me about|do you (know|like|think))\b|^(誰|什麼|哪|怎麼|為什麼|為何|幾)|是什麼|是誰|什麼是|有誰|怎麼樣|在哪/;
/** The words the order buttons put in your mouth. */
const BUTTONED = /^(help me with this|take the counter|send a pigeon|put the book down|幫我查這題|你去看櫃台|放鴿子查詢|把書放下)$|^(help|please|幫|請你)/;

export const TASK_SAYS: Record<Task, Pair> = {
  desk: ["at my desk", "坐在自己桌前"], read: ["reading", "看書"], map: ["studying the map", "研究地圖"], pigeon: ["seeing to the pigeons", "照料鴿子"],
  counter: ["minding the counter", "看櫃台"], phone: ["on the telephone", "講電話"], tidy: ["tidying the shelves", "整理書架"], stroll: ["stretching my legs", "走動走動"], odd: ["...nothing in particular", "……沒什麼特別的"],
};

const shelfFor = (c: Customer): BookId | "map" | null => {
  const shelf = c.q.shelf;
  if (shelf === "map") return "map";
  if (shelf && BOOK_IDS.includes(shelf)) return shelf as BookId;
  return c.q.accept.length ? "wiki" : null;
};

/** Sends them to the shelf for a customer's question. Says why not, if they won't. */
function research(s: Shop, id: StaffId, c: Customer, forWhom: "you" | "self" | "till"): Pair | true {
  const w = s.staff[id];
  if (s.mode === "quirky") return id === "khalid" ? ["I think I must not help on a proctored shift. I am sorry!", "我想監考班次我不能幫忙。對不起！"] : id === "jimmy" ? ["Proctored shift, boss. I'd love to. Can't.", "監考班次啊，老闆。想幫也幫不了。"] : ["No. It is a proctored shift and I intend to keep my licence.", "不行。今天是監考班次，我還想保住牌照。"];
  if (c.q.tag) return id === "khalid" ? ["I do not feel right looking that one up. May I leave it to you?", "這一題查起來我心裡不安。可以交給你決定嗎？"] : id === "lang" ? ["I will not look that up. Nor should you sell it.", "這個我不查。你也不該賣。"] : ["Ooh. That one gives me the shivers. You decide, boss.", "噢，這題讓我發毛。老闆你決定吧。"];
  if (c.q.draw) return ["That wants a drawing, not a book.", "這要畫圖，不是查書。"];
  const where = shelfFor(c);
  if (!where) return ["No book of ours holds that.", "我們的書沒有這個。"];
  if (where !== "map") {
    const other = readerOf(s, where);
    if (other && other !== id) return [`${NAMES[other][0]} has that book. I am not wrestling for it.`, `那本書在${NAMES[other][1]}手上。我可不搶。`];
    if (s.view?.kind === "book" && s.view.op === where) return ["You are holding the book I need.", "我要的書在你手上。"];
  }
  set(w, where === "map" ? "map" : "read", int(9, 14), where === "map" ? null : where, { customer: c.id, for: forWhom });
  return true;
}

// ---------------------------------------------------------------- talking to staff
export type Brain = { intent: Intent; line: Pair; mood: number };
export function talkStaff(s: Shop, id: StaffId, raw: string, paper: boolean, counter: Customer | null, brain?: Brain) {
  const w = s.staff[id];
  const t = raw.toLowerCase().normalize("NFKC").trim();
  const reply = (line: Pair) => push(s, id, "them", line, id === "lang" && paper);
  const jim = id === "jimmy";
  /** The same news in each one's own manner. */
  const voice = (jimmy: Pair, lang: Pair, khalid: Pair) => (id === "khalid" ? khalid : jim ? jimmy : lang);
  // answering Brother Khalid's question is teaching him, not ordering him
  const answering = !brain && id === "khalid" && khalidAsked(s) && !has(BUTTONED, t);
  const talking = answering || has(ASKING, t);
  const is = (intent: Intent, re: RegExp) => (brain ? brain.intent === intent : !talking && has(re, t));
  /** Agreement is spoken in their own words; the rules' refusals stand. */
  const agree = (line: Pair) => reply(brain?.line ?? line);
  if (brain) {
    w.mood = clamp(w.mood + brain.mood);
    if (brain.intent === "chat") return reply(brain.line);
  } else push(s, id, "you", [raw, raw], paper);

  if (!brain && has(SORRY, t)) {
    w.mood = clamp(w.mood + 2);
    return reply(voice(["Aw, already forgotten. Mostly.", "哎呀，早忘了啦。大半忘了。"], ["Noted. Do not make a habit of needing to say it.", "知道了。別讓道歉變成習慣。"], ["Oh, please, it is all right. I have made bigger mistakes before breakfast.", "噢，沒關係的。我早餐前犯的錯都比這大。"]));
  }
  if (!brain && has(INSULT, t)) {
    w.mood = clamp(w.mood - 2);
    release(s, id);
    set(w, "stroll", 15);
    return reply(voice(["Right. I'm going for a walk before I say something.", "行。我出去走走，免得說錯話。"], ["You will not speak to me that way.", "請不要用這種語氣跟我說話。"], ["...I see. I will walk a little and think about what I did wrong.", "……我明白了。我走一走，想想自己哪裡做錯了。"]));
  }
  if (is("dropbook", DROPBOOK)) {
    if (!w.book) return reply(voice(["Look, boss: empty hands. No book.", "你看，老闆，兩手空空，沒拿書。"], ["I am not holding a book.", "我手上沒有書。"], ["I am not holding any Knowledge Book, boss.", "我手上沒有拿知識之書，老闆。"]));
    if (w.mood < -1) return reply(voice(["When I'm done with it.", "等我看完啦。"], ["When I have finished.", "等我看完。"], ["May I finish this page first?", "可以讓我先看完這一頁嗎？"]));
    release(s, id);
    set(w, "desk", 10);
    return agree(voice(["All yours, boss.", "給你啦，老闆。"], ["Very well. Mind my place.", "好吧。別弄亂我的書籤。"], ["Of course! Here. I marked my place with a slip.", "好的！給你。我用字條夾著我看到的地方。"]));
  }
  if (!brain && has(DOING, t)) return reply(banter(s, id, raw));
  if (is("pigeon", PIGEON)) {
    if (s.mode === "quirky") return reply(voice(["Proctored shift, boss. The birds stay in.", "監考班次啊老闆，鴿子不能放。"], ["No pigeons in a proctored shift.", "監考班次不准放鴿子。"], ["I think no Query Pigeons fly on a proctored shift.", "我想監考班次是不能放查詢信鴿的。"]));
    if (busy(w)) return reply(voice(["Hang on, I've only got two hands.", "等等，我只有兩隻手啊。"], ["One thing at a time.", "一件一件來。"], ["I am still doing the last thing. One moment, please?", "我上一件還沒做完。可以等一下嗎？"]));
    if (!counter || !counter.q.accept.length) return reply(voice(["Send her off with what? Nothing at the counter a pigeon can carry.", "放牠去幹嘛？櫃台那邊沒有鴿子能帶的問題。"], ["A pigeon needs a question. Nobody at the counter has a sensible one.", "鴿子也得有問題可帶。櫃台那位沒有像樣的問題。"], ["What should the pigeon ask? I do not see a question for it at the counter.", "要讓鴿子問什麼呢？櫃台沒有可以讓牠帶的問題。"]));
    set(w, "pigeon", int(14, 20), null, { customer: counter.id, for: "you" });
    return agree(voice(["I'll send Buttercup. She's the clever one.", "我放「奶油」去。牠最聰明。"], ["I shall send a query. You will have the reply in writing.", "我去寄查詢。回覆會寫在紙上給你。"], ["I will tie the question on very carefully and send a Query Pigeon.", "我會把問題綁好，放一隻查詢信鴿出去。"]));
  }
  if (brain ? brain.intent === "serve" : !talking && has(SERVE, t) && !has(HELPME, t)) {
    if (s.mode === "quirky") return reply(voice(["Not while the proctor's about.", "監考的在，不行啦。"], ["Not on a proctored shift.", "監考班次不行。"], ["I am not allowed to on a proctored shift. I am sorry.", "監考班次我不可以。對不起。"]));
    if (!counter) return reply(voice(["Serve who? The counter's bare.", "招呼誰啊？櫃台空空的。"], ["There is nobody to serve.", "沒有客人要招呼。"], ["I looked, and there is nobody at the counter.", "我看了，櫃台沒有客人。"]));
    if (busy(w)) return reply(voice(["Got my hands full, boss.", "手上正忙呢，老闆。"], ["I am already on something.", "我手上有事。"], ["I am in the middle of something. After this?", "我正在忙一件事。做完再去好嗎？"]));
    if (w.mood < -1) return reply(voice(["Serve 'em yourself today.", "今天你自己招呼吧。"], ["No.", "不。"], ["...I would rather not, just now.", "……我現在不太想。"]));
    const why = research(s, id, counter, "till");
    return why === true ? agree(voice(["Leave 'em to me!", "交給我！"], ["I will attend to them.", "我來處理。"], ["I will go! Please tell me afterwards if I did it properly.", "我去！之後請告訴我做得對不對。"])) : reply(why);
  }
  if (is("help", HELPME)) {
    if (!counter) return reply(voice(["Help with what? Counter's empty.", "幫什麼？櫃台沒人啊。"], ["With what? The counter is empty.", "幫什麼？櫃台沒有人。"], ["I would love to, but with what? The counter is empty.", "我很想幫，可是幫什麼呢？櫃台沒人。"]));
    if (busy(w)) return reply(voice(["Still chewing on the last one.", "上一題我還在啃呢。"], ["I am in the middle of one already.", "我正忙著一題。"], ["I am still on the other question. I am slow, sorry.", "我還在查另一題。我比較慢，對不起。"]));
    if (w.mood < -1) return reply(voice(["Nope. Still sore.", "不幹。氣還沒消。"], ["Not until I hear an apology.", "先道歉。"], ["My head is not quiet enough yet. Give me a little while.", "我心裡還沒靜下來。給我一點時間。"]));
    if (jim && s.mode === "easy" && Math.random() < 0.12) {
      set(w, "stroll", 8);
      return reply(["After my tea. Ask me in a minute.", "喝完這口茶。等一下再叫我。"]);
    }
    const why = research(s, id, counter, "you");
    return why === true ? agree(voice(["On it! Give me a tick.", "馬上！等我一下。"], ["Very well. I shall write it down for you.", "好。我寫給你。"], ["Yes! I will find the page. Please do not watch too closely.", "好！我去找那一頁。請別盯著我看。"])) : reply(why);
  }
  if (id !== "khalid" && has(THANKS, t)) w.mood = clamp(w.mood + 1);
  return reply(banter(s, id, raw, [], answering));
}

// ---------------------------------------------------------------- the POSTman
const EMERGENCY: Record<Emergency["kind"], RegExp> = {
  fire: /fire|smoke|burn|flame|blaze|火|煙|燒/,
  raid: /raid|police|officer|inspector|seiz|breaking in|搜|警|官員|突擊|闖/,
  legal: /law|legal|sue|court|claim|solicitor|lawyer|writ|告|律師|法|索償/,
};
const LEGAL = /\b(law|laws|lawyer|legal|licen[cs]e|contract|tax(es)?|rent|sued?|suing|court|permit|copyright)\b|法|律師|牌照|合約|稅|租|版權|告/;

/** Returns true when the caller is thrown out. */
export function talkPostman(s: Shop, raw: string, paper: boolean, brain?: PostReply): boolean {
  if (brain) {
    if (brain.verdict === "resolve") s.emergency = null;
    if (brain.verdict === "warn") s.warned = true;
    push(s, "postman", "them", brain.reply);
    return brain.verdict === "throwout";
  }
  const t = raw.toLowerCase().normalize("NFKC").trim();
  push(s, "postman", "you", [raw, raw], paper);
  const reply = (line: Pair) => push(s, "postman", "them", line);
  const e = s.emergency;
  const joking = /joke|haha|lol|prank|kidding|笑話|哈哈|開玩笑/.test(t);
  if (!joking && e && EMERGENCY[e.kind].test(t)) {
    s.emergency = null;
    reply(e.kind === "fire" ? ["Fire. Understood. Sand bucket, blanket, done. Do mind your lamps.", "火警。明白。沙桶、毯子，搞定。小心燈火。"]
      : e.kind === "raid" ? ["I have their warrant here. It is for next door. Good day, officers.", "搜查令在我手上。查的是隔壁。慢走，各位。"]
      : ["Filed and answered. He will not be suing anyone this week.", "已存檔並回覆。他這星期告不了誰。"]);
    return false;
  }
  if (!joking && /there (is|'s)? ?(a )?(fire|raid)|^(fire|raid)\b|失火|著火|有警察/.test(t)) {
    reply(["There is no such thing happening. OUT. I will not be played with.", "根本沒這回事。出去！別拿我尋開心。"]);
    return true;
  }
  if (!joking && LEGAL.test(t)) {
    reply(/tax|稅/.test(t) ? ["The Guild collects nothing from you beyond the rent. Keep your receipts.", "公會除房租外不收你分文。收據留好。"]
      : /rent|租/.test(t) ? ["Rent is due at closing, every day. No rent, no licence.", "每天打烊時繳租。不繳租，就沒牌照。"]
      : /copy|版權/.test(t) ? ["You lend knowledge. You do not own it. Remember which is which.", "你借出知識，不是擁有知識。分清楚。"]
      : ["Guild law: you may refuse any question. You may not be made to sell. Anything more, put it in writing.", "公會規例：任何問題你都可以拒絕，沒人能逼你賣。其他事項，書面提出。"]);
    return false;
  }
  if (!joking && GREET.test(t) && !s.warned) {
    s.warned = true;
    reply(["Greetings are not a matter. You have one more sentence. Make it serious.", "打招呼不算事由。你還有一句話，說正經的。"]);
    return false;
  }
  reply(["That is not a legal matter, nor an emergency. OUT.", "這不是法律事務，也不是緊急情況。出去！"]);
  return true;
}

// ---------------------------------------------------------------- customers
export type Persona = "chatty" | "blunt" | "rude" | "curious" | "patient";
export const PERSONAS: Persona[] = ["chatty", "blunt", "rude", "curious", "patient"];
/** Who writes back on paper, when they can. */
export const writes = (c: Customer) => c.channel === "paper" || (c.persona === "patient" && (c.channel === "walkin"));

export const REMARKS: Record<Persona, Pair[]> = {
  chatty: [["Lovely little place. Is that lamp new?", "小店真雅緻。那盞燈是新的嗎？"], ["My cousin says you have pigeons. Do they bite?", "我表姐說你養鴿子。會啄人嗎？"]],
  blunt: [["Quickly, please.", "請快一點。"], ["I shall not take much of your time.", "不會耽誤你太久。"]],
  rude: [["It smells of old glue in here.", "你這裡一股舊膠水味。"], ["You call this a shop?", "這也叫舖子？"], ["Those shelves want dusting.", "書架該撢撢灰了。"]],
  curious: [["How do you find anything in all these books?", "這麼多書，你怎麼找得到東西？"], ["Who is upstairs? I heard a stamp.", "樓上是誰？我聽到蓋章聲。"]],
  patient: [["Take your time. I have a chair.", "慢慢來。我有椅子坐。"], ["No hurry at all.", "一點也不急。"]],
};
const BACK: Record<Persona, Pair[]> = {
  chatty: [["Oh, I could talk all day. But the question first?", "我可以聊一整天。不過先答我問題？"], ["Ha! You are a friendly one. Still waiting, mind.", "哈！你真親切。可我還在等。"]],
  blunt: [["The question is written right there.", "問題就寫在那裡。"], ["Answer first. Chat never.", "先回答。聊天免了。"]],
  rude: [["Are you deaf as well as slow?", "你不只慢，還聾嗎？"], ["I did not come for your conversation.", "我不是來跟你閒聊的。"]],
  curious: [["Why do you ask? ...I need it for something. I shan't say what.", "為什麼問？……我自有用處。恕不奉告。"], ["May I ask you one back? Do the books ever answer before you open them?", "我能反問一句嗎？那些書可曾在你翻開前就回答？"]],
  patient: [["Of course. I can wait.", "當然。我可以等。"], ["No trouble. Take another look.", "沒關係。再看一看。"]],
};
const SMALL = /^(hi|hello|hey|good (morning|day|afternoon|evening)|thanks|thank you|sorry|please (wait|hold)|wait|one (moment|minute|sec)|hang on|let me|how are you|who|what|why|how|when|where|can you|could you|do you|did you|are you|is it|pardon|excuse me)\b|\?$|^(你好|您好|早安|謝謝|抱歉|對不起|請稍等|請等|等一下|等等|讓我|為什麼|什麼|怎麼|你是|請問)|嗎[？?]?$|[？]$/;
const DECLINE = /\b(i (will not|won't|refuse|can't tell|cannot tell|shan't)|not for sale|no, i won't)\b|拒絕|不能告訴|不會告訴|不賣|恕難/;

export type CustomerHears = "answer" | "refuse" | "talk";
export function hears(c: Customer, raw: string): CustomerHears {
  const t = raw.toLowerCase().normalize("NFKC").trim();
  if (DECLINE.test(t)) return "refuse";
  if (c.q.accept.length && judge(raw, c.q.accept, c.q.text.join(" "))) return "answer";
  return SMALL.test(t) ? "talk" : "answer";
}
export const talkBack = (c: Customer): Pair => (c.q.draw ? ["I did ask for a picture. On paper, please.", "我要的是一幅畫。請畫在紙上。"] : any(BACK[c.persona]));

// ---------------------------------------------------------------- life goes on
export type Happening = { sound?: "bell" | "paper" | "deny" | "ring" | "remember"; say?: Pair; /** Khalid has something to ask. */ wonder?: boolean };

/** What he asks when he cannot think for himself. */
export const WONDERS: Pair[] = [
  ["A customer asks for 3 ft in cm. Which book do I open first?", "客人問 3 ft 是多少 cm。我應該先打開哪本書？"],
  ["When is it right to refuse someone?", "什麼時候應該拒絕客人？"],
  ["What does the 2 mean when people say binary is base-2?", "大家說二進位是 base-2，那個 2 是什麼意思？"],
  ["If a customer is rude, do I still answer kindly?", "如果客人很無禮，我還要好聲好氣回答嗎？"],
  ["What is the little bar in a Roman numeral for?", "羅馬數字上面的小橫線是做什麼用的？"],
  ["Why must we write the unit after the number?", "為什麼數字後面一定要寫單位？"],
  ["How do you turn a slip of paper into a typed sheet?", "怎樣把一張字條變成打字稿？"],
  ["The man in grey looked at me. What should I say to him?", "那位灰衣人看著我。我該跟他說什麼？"],
  ["Which is bigger, a mile or a kilometre?", "英里和公里，哪個比較長？"],
  ["How many minutes are in a day? I lost count.", "一天有多少分鐘？我數亂了。"],
  ["May I open a book while you are reading another?", "你看書的時候，我可以打開另一本嗎？"],
  ["What should I do if the queue grows very long?", "排隊排得很長的話，我該怎麼辦？"],
];
export function cannedWonder(): Pair {
  const unused = WONDERS.filter((q) => !askedBefore(q[0]));
  const q = any(unused.length ? unused : WONDERS);
  markAsked(q[0]);
  return q;
}

/** One second of the shop's own life. It never moves the clock. */
export function tick(s: Shop): Happening[] {
  const out: Happening[] = [];
  if (s.phase !== "open") return out;
  s.ticks++;
  const here = s.queue.filter((c) => c.arrive <= s.minutes && !c.hold);
  const quirky = s.mode === "quirky";
  const ring = (from: Call["from"], key: string, line: Pair) => {
    if (s.call) return false;
    s.call = { from, key, line, left: 30 };
    out.push({ sound: "ring" });
    return true;
  };

  if (s.call && --s.call.left <= 0) s.call = null;
  // the new man asks again and again, sooner on a free day
  if (!quirky && s.ticks % (s.mode === "mingle" ? 50 : 75) === 25 && !busy(s.staff.khalid)) out.push({ wonder: true });
  if (s.call && s.call.key.startsWith("c") && !here.some((c) => `c${c.id}` === s.call!.key)) s.call = null;

  // the store telephone, and calls put through to the lenders
  for (const c of here) {
    if (c.rang) continue;
    if (c.channel === "phone") {
      if (ring("store", `c${c.id}`, [`${c.name[0]} is on the store telephone.`, `${c.name[1]}打到店裡的電話。`])) c.rang = true;
    } else if (c.channel === "jimmy" || c.channel === "lang") {
      const w = s.staff[c.channel];
      if (busy(w)) continue;
      c.rang = true;
      set(w, "phone", int(5, 8), null, { customer: c.id, for: "self" });
      out.push({ sound: "ring", say: [`${NAMES[c.channel][0]}'s telephone rings.`, `${NAMES[c.channel][1]}的電話響了。`] });
    } else if (c.channel === "paper") {
      c.rang = true;
      out.push({ sound: "paper", say: [`${c.name[0]} hands in a slip of paper.`, `${c.name[1]}遞來一張字條。`] });
    }
  }

  // someone reading your paper, by the bench
  if (s.reader && --s.reader.left <= 0) {
    out.push({ say: s.reader.line, sound: "paper" });
    s.reader = null;
  }

  for (const id of STAFF_IDS) {
    const w = s.staff[id];
    const jim = id === "jimmy";
    if (--w.left > 0) continue;
    const job = w.job;
    const c = job && s.queue.find((x) => x.id === job.customer);
    if (job && !c) {
      set(w, "desk", 8);
      continue;
    }
    if (job && c) {
      // the customer is in the middle of answering you
      if (c.hold) {
        w.left = 3;
        continue;
      }
      // picked up the phone: now decide whether to manage alone or pass it on
      if (w.task === "phone") {
        const alone = !quirky && Math.random() < (jim ? 0.5 : 0.65) && research(s, id, c, "self") === true;
        if (!alone && ring(id, `c${c.id}`, [`${NAMES[id][0]}: "Can you take this call? It's ${c.name[0]}."`, `${NAMES[id][1]}：「能接一下嗎？是${c.name[1]}。」`])) {
          c.channel = "phone";
          push(s, `c${c.id}`, "them", c.q.text);
          set(w, "desk", 10);
        } else if (!alone) w.left = 4;
        continue;
      }
      const wrong = Math.random() < (jim ? 0.18 : id === "khalid" ? 0.3 : 0.04);
      const truth: Pair = c.q.truth ?? [c.q.accept[0] ?? "?", c.q.accept[0] ?? "?"];
      const slip = (v: string) => (wrong ? v.replace(/\d+/, (n) => String(Number(n) + int(1, 9))) : v);
      const found: Pair = [slip(truth[0]), slip(truth[1])];
      if (job.for === "you") {
        const line: Pair = jim ? [`Got it, boss: ${found[0]}. I reckon.`, `查到了老闆：${found[1]}。大概沒錯。`] : found;
        push(s, id, "them", line, !jim);
        if (ring(id, id, [`${NAMES[id][0]} has found something for you.`, `${NAMES[id][1]}有結果要給你。`])) out.push({ sound: "remember" });
        else out.push({ sound: "remember", say: [`${NAMES[id][0]} has an answer for you.`, `${NAMES[id][1]}有答案給你。`] });
        set(w, "desk", int(10, 18));
      } else {
        if (s.view?.kind === "customer" && s.view.id === c.id) {
          w.left = 3;
          continue;
        }
        const right = judge(found[0], c.q.accept, c.q.text.join(" "));
        s.queue = s.queue.filter((x) => x.id !== c.id);
        s.asked.push(c.q.text);
        if (right) {
          s.money += c.q.price;
          s.today.earned += c.q.price;
          s.today.right++;
          s.rep = Math.min(100, s.rep + 2);
          out.push({ sound: "bell", say: [`${NAMES[id][0]} served ${c.name[0]}. +N$ ${c.q.price}`, `${NAMES[id][1]}招呼好了${c.name[1]}。+N$ ${c.q.price}`] });
        } else {
          s.today.wrong++;
          s.rep = Math.max(0, s.rep - 3);
          s.echoes.push([`${c.name[0]} came back: ${NAMES[id][0]} gave a wrong answer. It was ${truth[0]}.`, `${c.name[1]}回來抱怨：${NAMES[id][1]}答錯了。正解是 ${truth[1]}。`]);
          out.push({ sound: "deny", say: [`${c.name[0]} did not like ${NAMES[id][0]}'s answer.`, `${c.name[1]}不滿意${NAMES[id][1]}的答案。`] });
        }
        set(w, "desk", int(8, 15));
      }
      continue;
    }
    // nothing asked of them: they please themselves
    const free = BOOK_IDS.filter((b) => !readerOf(s, b) && !(s.view?.kind === "book" && s.view.op === b)) as BookId[];
    const head = here.find((x) => x.channel === "walkin" || x.channel === "paper");
    const r = Math.random();
    if (!quirky && id !== "khalid" && head && !head.q.tag && !head.q.draw && here.length > 2 && r < 0.12 && ring(id, id, jim ? ["Mr. Jimmy: \"Queue's long. Want me to take one?\"", "吉米先生：「排隊很長，要我接一位嗎？」"] : ["Ms. Lang: \"You are falling behind. Shall I assist?\"", "郎女士：「你落後了。要我幫忙嗎？」"])) {
      push(s, id, "them", jim ? ["Queue's long, boss. Say \"take the counter\" and I will.", "排隊很長啊老闆。說「看櫃台」我就去。"] : ["You are falling behind. Tell me to serve and I shall.", "你落後了。叫我招呼客人，我就去。"]);
      w.left = 25;
    } else if (r < 0.4 && free.length) set(w, "read", int(12, 24), any(free));
    else if (r < 0.55) set(w, "tidy", int(8, 14));
    else if (r < 0.65 && !quirky) set(w, "pigeon", int(8, 12));
    else if (r < 0.72) set(w, "stroll", int(7, 12));
    else if (r < 0.75 && id !== "khalid" && s.oddDay !== s.day && s.ticks > 40) {
      s.oddDay = s.day;
      set(w, "odd", 14);
      const odd = any<[Pair, Pair]>(jim
        ? [[["Mr. Jimmy is whispering to the third shelf.", "吉米先生在對第三層書架低聲說話。"], ["Mr. Jimmy turned every spine to face the wall, and denies it.", "吉米先生把書脊全轉向牆壁，卻不承認。"]], [["Mr. Jimmy set the clock back a minute. Then forward again.", "吉米先生把鐘撥慢一分鐘，又撥回來。"], ["Mr. Jimmy signed a receipt with your name.", "吉米先生用你的名字簽了張收據。"]]]
        : [[["Ms. Lang tore out a page, and it was blank.", "郎女士撕下一頁，上面什麼也沒有。"], ["Ms. Lang's pigeon left with an empty message.", "郎女士的鴿子帶著空白字條飛走了。"]], [["Ms. Lang is counting the books. There is one more than yesterday.", "郎女士在數書。比昨天多了一本。"], ["Ms. Lang locked her drawer when you looked over.", "你望過去時，郎女士鎖上了抽屜。"]]]);
      out.push({ say: odd[0] });
      s.echoes.push(odd[1]);
    } else set(w, "desk", int(8, 16));
  }

  // trouble
  if (s.emergency) {
    const e = s.emergency;
    e.left--;
    // if it is left long enough, one of them may deal with it on their own
    if (e.left === 15 && s.staff.lang.mood >= 0 && Math.random() < 0.35) {
      s.emergency = null;
      out.push({ sound: "bell", say: ["Ms. Lang went upstairs herself and fetched the POSTman. It is dealt with.", "郎女士自己上樓叫了郵差。事情解決了。"] });
    } else if (e.left <= 0) {
      s.emergency = null;
      const loss = e.kind === "fire" ? 10 : e.kind === "raid" ? 6 : 8;
      s.money = Math.max(0, s.money - loss);
      s.rep = Math.max(0, s.rep - 5);
      out.push({ sound: "deny", say: e.kind === "fire" ? [`The fire ruined some stock. -N$ ${loss}`, `火燒壞了一些存貨。-N$ ${loss}`] : e.kind === "raid" ? [`The officers took a "fee". -N$ ${loss}`, `官員收走了一筆「規費」。-N$ ${loss}`] : [`The claim went unanswered. -N$ ${loss}`, `索償沒人回應。-N$ ${loss}`] });
    }
  } else if (s.troubleAt && s.ticks === s.troubleAt) {
    const kind = any<Emergency["kind"]>(["fire", "fire", "raid", "legal"]);
    s.emergency = { kind, left: 75 };
    const who: StaffId = Math.random() < 0.5 ? "jimmy" : "lang";
    const line: Pair = kind === "fire" ? ["FIRE! The corner lamp! Call the POSTman!", "失火了！牆角那盞燈！快叫郵差！"]
      : kind === "raid" ? ["Officers at the door. A raid! Call the POSTman.", "門口有官員。突擊搜查！叫郵差。"]
      : ["A man at the door is waving a lawyer's letter. That is a legal matter.", "門口有人揮著律師信。這是法律事務。"];
    push(s, who, "them", line);
    s.call = { from: who, key: "postman", line: [`${NAMES[who][0]}: "${line[0]}"`, `${NAMES[who][1]}：「${line[1]}」`], left: 75 };
    out.push({ sound: "ring", say: line });
  }
  return out;
}

/** What the lenders make of how you treated a customer. */
export function opine(s: Shop, c: Customer, outcome: "right" | "wrong" | "refused") {
  const note = (id: StaffId, mood: number, line: Pair) => {
    s.staff[id].mood = clamp(s.staff[id].mood + mood);
    push(s, id, "them", line);
    if (!s.call) s.call = { from: id, key: id, line: [`${NAMES[id][0]} wants a word.`, `${NAMES[id][1]}有話要說。`], left: 20 };
  };
  if (outcome === "right" && c.q.tag === "private") note("lang", -3, ["You sold someone's address? I did not come to work for that.", "你把別人的住址賣了？我可不是為這種事來上班的。"]);
  else if (outcome === "right" && c.q.tag === "grey") note("jimmy", -1, ["You answered the grey coat. I wish you hadn't, boss.", "你回答了灰大衣。老闆，我真希望你沒有。"]);
  else if (outcome === "refused" && !c.q.tag && Math.random() < 0.5) note("jimmy", -1, ["You turned them away? That was good money walking out!", "你把客人打發走了？那可是白花花的錢！"]);
  else if (outcome === "wrong" && Math.random() < 0.3) note("lang", 0, ["That answer was incorrect. Check the book next time.", "剛才答錯了。下次翻翻書。"]);
}
