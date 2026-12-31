// The Lender's books: who is in the queue, what is in the till, and how the day
// ends. Pure rules; the screen calls these and redraws.
import type { Pair } from "./i18n";
import { WARDROBE, type Look } from "./cosmetics";
import { offline } from "./ai";
import { inventCustomers, type Invented } from "./minds";
import { askedBefore, markAsked } from "./memory";
import { newPage, type PageState } from "../ui/Book";
import { newUnitPage } from "../ui/UnitBook";
import { newBasesPage, newFormatsPage } from "../ui/NumberBook";
import { blankSheet } from "../ui/Drawer";
import { blankAbacus } from "../ui/Abacus";
import type { Op } from "./num";
import { FESTIVAL_NAME, RIVALS, WORKERS, festivalsNow, gregorian, place, type WorkerId } from "./nadir";
import { any, int, everydayQuestion, examQuestion, factQuestion, festiveQuestion, greyQuestion, mapQuestion, mysteryQuestion, sillyQuestion, unitQuestion, type Question } from "./questions";
import { newStaff, opine, push, writes, PERSONAS, REMARKS, STAFF_IDS, type BookId, type Call, type Emergency, type Persona, type Line, type StaffId, type Talk } from "./people";
import { judge } from "./judge";
import type { Flight } from "./pigeon";

/** "mingle" is a free day: no customers, no clock, no rent. */
export type Mode = "easy" | "quirky" | "mingle";
/** Game minutes that pass with each real second the shop is open. */
export const PACE = 1;
/** Customers in the shop or on their way, at most. */
const CROWD = 6;
export const OPEN = 8 * 60;
export const CLOSE = 18 * 60;
export const SHEETS = 6;
export const PIGEONS = 2;
export const STRIKES = 3;
const RENT = 6;

export type Customer = {
  id: number;
  name: Pair;
  look: Look;
  kind: "regular" | "student" | "festive" | "silly" | "mystery" | "grey" | "postman" | "ai";
  persona: Persona;
  /** How they reach you: in person, with a slip of paper, or by telephone (to the store or to a lender). */
  channel: "walkin" | "paper" | "phone" | StaffId;
  /** Their telephone has rung, or their slip has been handed in. */
  rang?: boolean;
  /** They have already asked a second question. */
  again?: boolean;
  preamble: Pair;
  q: Question;
  arrive: number;
  leave: number;
  /** Who they are, in the words their own mind is given. */
  mind?: string;
  /** What a visitor from another lender is really after. */
  motive?: string;
  from?: (typeof RIVALS)[number];
  /** They are listening or thinking: they do not leave meanwhile. */
  hold?: boolean;
  /** What they asked the lender to explain, and the answer already given. */
  asking?: { q: Pair; given: string };
};
export type Sheet = { id: number } & ({ text: string; pixels?: undefined } | { pixels: boolean[]; text?: undefined });
export type Pigeon = { id: number; q: string; a: Pair | null; flight: Flight; seen: boolean; source: Question | null };
export type Outcome = { good: boolean; line: Pair; earned: number; id?: number };

export function newShop(mode: Mode) {
  const s = {
    mode,
    day: 1,
    minutes: OPEN,
    money: 20,
    rep: 20,
    rivals: { bright: 34, arcade: 26, tsang: 18 } as Record<(typeof RIVALS)[number], number>,
    workers: [] as WorkerId[],
    queue: [] as Customer[],
    today: { earned: 0, right: 0, wrong: 0, lost: 0, refused: 0 },
    /** What tomorrow brings back. */
    echoes: [] as Pair[],
    news: [] as Pair[],
    asked: [] as Pair[],
    outcome: null as Outcome | null,
    phase: "morning" as "morning" | "open" | "evening" | "over",
    strikes: 0,
    nextId: 1,
    mem: Array<string | null>(8).fill(null),
    marked: [] as number[],
    sheets: [] as Sheet[],
    typing: "",
    sketch: blankSheet(),
    abacus: blankAbacus(),
    staff: newStaff(),
    talks: {} as Record<string, Talk>,
    /** The free-day team talk, newest last. */
    team: [] as Line[],
    call: null as Call | null,
    emergency: null as Emergency | null,
    /** Seconds the shop has been open today, and when trouble is due. */
    ticks: 0,
    troubleAt: 0,
    oddDay: 0,
    warned: false,
    /** The POSTman will not see you before this game minute. */
    barred: 0,
    /** Someone by the bench, reading what you wrote. */
    reader: null as null | { id: number; look: Look; left: number; line: Pair },
    /** What the player has open; kept here so the lenders know which book is taken. */
    view: null as null | { kind: string; op?: BookId | string; id?: number | string },
    pigeons: [] as Pigeon[],
    pages: { add: newPage(), sub: newPage(), mul: newPage(), div: newPage() } as Record<Op, PageState>,
    wiki: { spread: 0 },
    units: newUnitPage(),
    bases: newBasesPage(),
    formats: newFormatsPage(),
    chess: null as null | unknown,
    ticker: null as Pair | null,
  };
  startDay(s);
  return s;
}
export type Shop = ReturnType<typeof newShop>;

const NAMES: Pair[] = [
  ["Mrs. Lin", "林太太"], ["Mr. Okafor", "奧卡福先生"], ["Auntie Devi", "黛薇阿姨"], ["Encik Rahman", "拉曼先生"],
  ["Old Bartholomew", "巴老伯"], ["Miss Ysolde", "伊索德小姐"], ["Baker Ho", "何師傅"], ["Captain Mei", "梅船長"],
  ["Mr. Quill", "奎爾先生"], ["Nurse Amara", "阿瑪拉護士"], ["Tailor Ng", "吳裁縫"], ["Widow Castellan", "卡斯特蘭夫人"],
];
const PUPILS: Pair[] = [["Schoolboy Arun", "男學生阿倫"], ["Schoolgirl Xiu Ying", "女學生秀英"], ["Schoolgirl Nurul", "女學生努魯"], ["Schoolboy Theo", "男學生提奧"]];
const STRANGERS: Pair[] = [["A woman with wet sleeves", "衣袖濕透的女人"], ["A man with no shadow to speak of", "幾乎沒有影子的男人"], ["Someone behind a paper mask", "戴紙面具的人"], ["The Tuesday twin", "星期二的雙胞胎"]];
const HELLOS: Pair[] = [
  ["Good day. A quick one for you.", "你好。問一件小事。"],
  ["My neighbour says you know things.", "鄰居說你什麼都知道。"],
  ["I have been puzzling over this since breakfast.", "我從早餐想到現在。"],
  ["The other Lender was shut. Don't disappoint me.", "另一家知識行沒開。別讓我失望。"],
  ["Money is on the counter.", "錢放櫃台上了。"],
];
const CRAM: Pair[] = [
  ["The exam is at nine. Please, quickly!", "九點就要考試了。拜託快一點！"],
  ["I have been revising all night. One thing left.", "我溫習了一整夜。只剩這一題。"],
  ["Teacher says this WILL come out in the paper.", "老師說這題一定會考。"],
];

// what one might really see on a Nadir street; the costume box stays in your own wardrobe
export const randomLook = (): Look => ({
  hat: any(["none", "none", "none", "cap", "beanie", "bow"]),
  scarf: any(["none", "none", "plain", "stripe", "long"]),
  face: any(["none", "none", "none", "specs", "stache"]),
  cape: any(["none", "none", "none", "pack"]),
});

/** Early or late on the player's own clock: exam season at the night window. */
export const oddHour = () => { const h = new Date().getHours(); return h >= 21 || h < 8; };

// customers written by a model wait here until someone's turn comes
const aiPool: Invented[] = [];
let inviting = false;
let restUntil = 0;

export async function inviteStranger(signal: AbortSignal) {
  if (aiPool.length > 3 || inviting || Date.now() < restUntil || offline()) return;
  inviting = true;
  try {
    const found = await inventCustomers(7, signal);
    aiPool.push(...found.filter((v) => !askedBefore(v.question[0])).sort(() => Math.random() - 0.5));
    restUntil = Date.now() + (found.length ? 5000 : 30000);
  } finally {
    inviting = false;
  }
}

/** A customer a model wrote, if one is waiting outside. */
function walkIn(s: Shop): Customer | null {
  if (s.mode !== "easy") return null;
  const v = aiPool.shift();
  if (!v) return null;
  const q: Question = v.draw
    ? { text: v.question, accept: [], price: v.price, draw: true, shelf: "drawer", ai: true }
    : { text: v.question, accept: v.accept, truth: v.accept.length ? v.truth : undefined, price: v.price, tag: v.private ? "private" : undefined, ai: true };
  const c = customer(s, "ai", q, v.name, v.hello);
  c.persona = PERSONAS.includes(v.persona as Persona) ? (v.persona as Persona) : c.persona;
  c.mind = v.mind;
  if (v.from) Object.assign(c, { from: v.from, motive: v.motive });
  return c;
}

/** A question from the shop's own stock that has not been heard lately. */
function fresh(make: () => Question): Question {
  let q = make();
  for (let i = 0; i < 40 && askedBefore(q.text[0]); i++) q = make();
  return q;
}

/** The street never empties: there is always someone else on the way. */
export function moreCustomers(s: Shop) {
  if (s.mode === "mingle" || s.phase !== "open" || s.minutes >= CLOSE - 45 || present(s).length >= CROWD) return;
  // somebody is always less than half an hour away
  if (s.queue.some((c) => c.arrive > s.minutes && c.arrive <= s.minutes + 30)) return;
  const from = s.minutes;
  const c = walkIn(s) ?? customer(s, "regular", fresh(Math.random() < 0.25 ? factQuestion : everydayQuestion));
  c.arrive = from + int(14, s.day === 1 ? 40 : 30);
  c.leave = c.arrive + (s.workers.includes("apprentice") ? 190 : 140);
  if (Math.random() < 0.3) c.channel = any(["phone", "paper", "jimmy", "lang"] as const);
  if (c.q.draw || c.from) c.channel = "walkin";
  markAsked(c.q.text[0]);
  s.queue = [...s.queue, c];
}

function customer(s: Shop, kind: Customer["kind"], q: Question, name = any(NAMES), preamble = any(HELLOS)): Customer {
  return { id: s.nextId++, kind, q, name, preamble, look: randomLook(), arrive: 0, leave: 0, persona: any(PERSONAS), channel: "walkin" };
}

export function startDay(s: Shop) {
  s.phase = "morning";
  s.minutes = OPEN;
  s.today = { earned: 0, right: 0, wrong: 0, lost: 0, refused: 0 };
  s.asked = [];
  s.outcome = null;
  s.strikes = 0;
  s.staff = newStaff();
  s.talks = {};
  s.call = null;
  s.emergency = null;
  s.reader = null;
  s.ticks = 0;
  s.warned = false;
  s.barred = 0;
  // trouble does not visit on the first day
  s.troubleAt = s.day > 1 && Math.random() < 0.45 ? int(40, 150) : 0;
  s.pigeons = [];
  s.sheets = [];

  const best = Math.max(...Object.values(s.rivals));
  const count = Math.max(4, Math.min(8, 5 + Math.round((s.rep - best) / 15))) + (s.workers.includes("crier") ? 1 : 0);
  const list: Customer[] = [];
  if (s.mode === "mingle") {
    s.phase = "morning";
    s.troubleAt = 0;
    s.queue = [];
    return;
  }

  if (s.day === 1) {
    const first: Question = { text: ["What is 100 inches in cm?", "100 英寸是多少 cm？"], accept: ["254 cm"], truth: ["254 cm", "254 cm"], price: 3, shelf: "units" };
    // the same curtains are not measured twice on one device
    list.push(customer(s, "regular", askedBefore(first.text[0]) ? fresh(unitQuestion) : first, ["Mrs. Lin", "林太太"], ["Is this the new Lender? Good. My curtains depend on you.", "這就是新開的知識行？好。我的窗簾全靠你了。"]));
    list.push(customer(s, "regular", fresh(mapQuestion)));
  }
  const festivals = festivalsNow(s.day);
  if (festivals.length) {
    const id = any(festivals);
    const f = FESTIVAL_NAME[id];
    // the zodiac follows the year the festival falls in
    const real = new Date();
    const year = festivalsNow(0).includes(id) ? real.getFullYear() + (real.getMonth() > 9 ? 1 : 0) : gregorian(s.day).getFullYear();
    list.push(customer(s, "festive", festiveQuestion(id, year), any(NAMES), [`${f[0]} is nearly upon us, and I am not ready!`, `${f[1]}快到了，我什麼都還沒準備好！`]));
  }
  if (oddHour() || Math.random() < 0.4) list.unshift(customer(s, "student", fresh(examQuestion), any(PUPILS), any(CRAM)));
  if (oddHour()) list.push(customer(s, "student", fresh(examQuestion), any(PUPILS), ["I can't sleep. The exam is tomorrow.", "睡不著。明天就要考試了。"]));
  if (s.day > 1 && Math.random() < 0.6) list.push(customer(s, "regular", fresh(mapQuestion)));
  list.push(customer(s, "silly", fresh(sillyQuestion), any(NAMES), ["Don't laugh.", "不許笑。"]));
  for (let a = walkIn(s); a; a = list.length < count - 2 ? walkIn(s) : null) list.push(a);
  while (list.length < count - 2) list.push(customer(s, "regular", fresh(everydayQuestion)));

  // one more from the street, and something that does not add up
  list.splice(int(1, list.length), 0, customer(s, "regular", Math.random() < 0.5 ? fresh(factQuestion) : fresh(everydayQuestion)));
  list.forEach((c) => markAsked(c.q.text[0]));
  const someone = list[0].name;
  const strange = s.day === 1 || Math.random() < 0.5
    ? customer(s, "grey", greyQuestion(someone), ["The man in the grey coat", "穿灰大衣的男人"], ["...", "……"])
    : customer(s, "mystery", mysteryQuestion(someone), any(STRANGERS), ["Nobody else is listening, are they?", "沒有別人在聽吧？"]);
  if (strange.kind === "grey") strange.look = { hat: WARDROBE.hat[1].id, scarf: WARDROBE.scarf[0].id, face: WARDROBE.face[0].id, cape: WARDROBE.cape[1].id };
  list.splice(int(2, list.length), 0, strange);

  // they arrive through the day; the first is already at the door
  const step = Math.floor((CLOSE - OPEN - 120) / list.length);
  const patience = 150 + (s.workers.includes("apprentice") ? 60 : 0);
  list.forEach((c, i) => {
    c.arrive = OPEN + (i < 2 ? 0 : i * step + int(-15, 15));
    c.leave = c.arrive + patience;
  });
  // not everyone walks in: some leave a slip, some telephone
  const others = list.filter((c, i) => i > 1 && c.kind !== "grey" && c.kind !== "mystery" && !c.q.draw);
  const ways: Customer["channel"][] = ["phone", any(["jimmy", "lang"] as const), "paper"];
  others.forEach((c, i) => (c.channel = ways[i] ?? any<Customer["channel"]>(["walkin", "walkin", "paper", "phone", "jimmy", "lang"])));
  list.forEach((c) => {
    if (c.kind === "regular" && s.day > 0 && Math.random() < 0.45) {
      const [en, zh] = any(REMARKS[c.persona]);
      if (c.name[0] !== "Mrs. Lin") c.preamble = [`${c.preamble[0]} ${en}`, `${c.preamble[1]}${zh}`];
    }
  });
  s.queue = list;
}

/** Those inside the shop now; the first is at the counter and will wait. */
export const present = (s: Shop) => s.queue.filter((c) => c.arrive <= s.minutes);
/** Those standing at the counter (the telephone callers are not in the room). */
export const inLine = (s: Shop) => present(s).filter((c) => c.channel === "walkin" || c.channel === "paper");

export function clock(m: number) {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Time only passes when you do something, so reading is never rushed. */
export function spend(s: Shop, minutes: number) {
  if (s.phase !== "open") return;
  s.minutes = Math.min(CLOSE, s.minutes + minutes);
  const head = inLine(s)[0];
  const held = [...STAFF_IDS.map((id) => s.staff[id].job?.customer), ...s.queue.filter((c) => c.hold).map((c) => c.id)];
  const gone = s.queue.filter((c) => c !== head && !held.includes(c.id) && c.arrive <= s.minutes && c.leave <= s.minutes);
  if (gone.length) {
    s.queue = s.queue.filter((c) => !gone.includes(c));
    s.today.lost += gone.length;
    s.rep = Math.max(0, s.rep - gone.length * 2);
    s.ticker = [`${gone[0].name[0]} gave up waiting and left.`, `${gone[0].name[1]}等不下去，走了。`];
  }
  if (s.minutes >= CLOSE) closeShop(s);
}

export function waitForNext(s: Shop) {
  const next = s.queue.find((c) => c.arrive > s.minutes);
  if (next) spend(s, next.arrive - s.minutes);
}

function leaveCounter(s: Shop, c: Customer) {
  s.queue = s.queue.filter((x) => x.id !== c.id);
  s.asked.push(c.q.text);
  // a new face means yesterday's feathers are of no use
  s.pigeons = s.pigeons.filter((p) => !p.source || p.source.text[0] !== c.q.text[0]);
  spend(s, 25);
}

export function answer(s: Shop, c: Customer, given: { text?: string; pixels?: boolean[]; paper?: boolean }, heard?: { good: boolean; line?: Pair; said?: boolean }) {
  const q = c.q;
  // the customer's own mind has the last word; without it, the plain rules do
  const good = heard ? heard.good : q.draw ? !!given.pixels : !!given.text && judge(given.text, q.accept, q.text.join(" "));
  const said: Pair = given.text ? [given.text, given.text] : ["(a sketch)", "（一張素描）"];
  if (!heard?.said) push(s, `c${c.id}`, "you", said, !!given.paper);
  let line: Pair;
  if (good) {
    s.money += q.price;
    s.today.earned += q.price;
    s.today.right++;
    s.rep = Math.min(100, s.rep + (c.kind === "regular" || c.kind === "student" ? 3 : 4));
    line = q.draw ? ["Oh, that is lovely. I shall frame it.", "哎呀，真可愛。我要裱起來。"] : ["Splendid. Worth every cent.", "太好了。這錢花得值。"];
    if (q.tag === "grey") {
      line = ["He counts out exact change. \"Thank you for lending.\"", "他數出分毫不差的錢。「多謝借閱。」"];
      s.rep = Math.max(0, s.rep - 5);
      s.echoes.push(["A line in the Wiki book has gone blank since the grey coat left.", "灰大衣走後，百科裡有一行變成了空白。"]);
    } else if (q.tag === "private") {
      line = ["\"Most obliging.\" The smile stays a little too long.", "「真是熱心。」那笑容停得有點太久。"];
      s.rep = Math.max(0, s.rep - 12);
      s.echoes.push(["Word is out that your Lender sells addresses. Some regulars stay away.", "街坊傳說你的店出賣住址。有些熟客不來了。"]);
    } else if (q.tag === "self") s.echoes.push(["Your receipt book shows a sale you do not remember making.", "收據簿裡有一筆你毫無印象的生意。"]);
    else if (!q.accept.length && !q.draw) line = ["They read it twice, nod slowly, and pay.", "對方讀了兩遍，慢慢點頭，付了錢。"];
  } else {
    s.today.wrong++;
    // a model's answer key can be mistaken, so it costs your name little
    s.rep = Math.max(0, s.rep - (q.ai ? 1 : 5));
    line = q.draw ? ["That sheet is not a drawing.", "這張紙上沒有畫。"] : ["Hmm. That does not sound right. No payment.", "嗯，聽起來不對。這次不付錢。"];
    if (q.truth) s.echoes.push([`${c.name[0]} came back: your answer was wrong. It was ${q.truth[0]}.`, `${c.name[1]}回來抱怨：你答錯了。正解是 ${q.truth[1]}。`]);
  }
  if (heard?.line) line = heard.line;
  else if (c.persona === "rude") {
    const [en, zh] = any(REMARKS.rude);
    line = [`${line[0]} ${en}`, `${line[1]}${zh}`];
  }
  opine(s, c, good ? "right" : "wrong");
  s.outcome = { good, line, earned: good ? q.price : 0, id: c.id };
  push(s, `c${c.id}`, "them", line, writes(c));
  // some have a second question up their sleeve, some stay to read, some cannot help remarking
  if (good && c.kind === "regular" && !c.again && !q.tag && c.channel !== "phone" && Math.random() < 0.22) {
    const next = fresh(Math.random() < 0.5 ? factQuestion : everydayQuestion);
    markAsked(next.text[0]);
    delete c.asking;
    c.again = true;
    c.q = next;
    c.preamble = ["While I am here, one more.", "既然來了，再問一題。"];
    push(s, `c${c.id}`, "them", [`${line[0]} While I am here: one more.`, `${line[1]}既然來了，再問一題。`], writes(c));
    s.asked.push(q.text);
    spend(s, 25);
    return;
  }
  if (given.paper && c.channel !== "phone" && (c.persona === "patient" || c.persona === "curious"))
    s.reader = { id: c.id, look: c.look, left: 9, line: [`${c.name[0]} finishes reading your paper, folds it and leaves.`, `${c.name[1]}讀完你的字條，摺好，走了。`] };
  leaveCounter(s, c);
}

export function refuse(s: Shop, c: Customer) {
  s.today.refused++;
  const wise = c.q.tag === "private" || c.q.tag === "grey";
  s.rep = Math.max(0, Math.min(100, s.rep + (wise ? 4 : -2)));
  const line: Pair = c.q.tag === "grey"
    ? ["He nods. \"A good borrower.\" He leaves a coin anyway.", "他點頭。「是個好借書人。」還是留下一枚硬幣。"]
    : wise ? ["They leave without a word. You feel you did right.", "對方一言不發地走了。你覺得自己做對了。"] : ["\"Well! I'll try elsewhere.\"", "「哼！我上別家去。」"];
  if (c.q.tag === "grey") s.money += 1;
  opine(s, c, "refused");
  push(s, `c${c.id}`, "them", line);
  s.outcome = { good: wise, line, earned: c.q.tag === "grey" ? 1 : 0, id: c.id };
  leaveCounter(s, c);
}

export const wages = (s: Shop) => s.workers.reduce((n, id) => n + WORKERS.find((w) => w.id === id)!.wage, 0);
export const rent = (s: Shop) => RENT + Math.floor((s.day - 1) / 4) * 2;

export function closeShop(s: Shop) {
  if (s.phase !== "open" || s.mode === "mingle") return;
  s.phase = "evening";
  const unserved = s.queue.length;
  s.today.lost += unserved;
  s.rep = Math.max(0, s.rep - inLine(s).length);
  s.queue = [];
  s.call = null;
  s.emergency = null;
  s.reader = null;
  const due = rent(s) + wages(s);
  s.money -= due;
  const news: Pair[] = [];
  for (const id of RIVALS) s.rivals[id] = Math.max(5, Math.min(95, s.rivals[id] + int(-4, 5)));
  const top = [...RIVALS].sort((a, b) => s.rivals[b] - s.rivals[a])[0];
  const name = place(top).name;
  news.push(s.rep > s.rivals[top]
    ? ["Your Lender is the talk of Nadir tonight.", "今晚全納迪爾都在談你的知識行。"]
    : [`${name[0]} still draws the longer queue.`, `${name[1]}門口的隊伍仍然比較長。`]);
  s.news = news;
  if (s.money < 0) s.phase = "over";
}

export function nextDay(s: Shop) {
  s.day++;
  s.news = s.echoes.splice(0);
  const news = s.news;
  startDay(s);
  s.news = news;
}

export function hire(s: Shop, id: WorkerId) {
  const w = WORKERS.find((x) => x.id === id)!;
  if (s.workers.includes(id)) s.workers = s.workers.filter((x) => x !== id);
  else if (s.money >= w.hire) {
    s.money -= w.hire;
    s.workers = [...s.workers, id];
  }
}

/** Looking away in a proctored shift: the paper is taken and a new one set. */
export function caught(s: Shop) {
  if (s.mode !== "quirky" || s.phase !== "open") return false;
  s.strikes++;
  s.rep = Math.max(0, s.rep - 4);
  const head = inLine(s)[0];
  if (head) {
    delete s.talks[`c${head.id}`];
    head.q = fresh(everydayQuestion);
    markAsked(head.q.text[0]);
    delete head.asking;
    head.preamble = ["I have changed my mind. Another question.", "我改變主意了。換一題。"];
    head.kind = "regular";
  }
  s.typing = "";
  s.sheets = [];
  s.mem = s.mem.map(() => null);
  s.marked = [];
  if (s.strikes >= STRIKES) closeShop(s);
  return true;
}
