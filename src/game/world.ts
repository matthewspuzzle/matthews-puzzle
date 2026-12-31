// The words of this shop, and what is going on in it right now. Every mind that
// speaks (by model or offline) takes its vocabulary from here, so a lender never
// talks about things the Lender does not have.
import { bookName, translate, type Pair } from "./i18n";
import { NAMES, STAFF_IDS, TASK_SAYS, type BookId, type StaffId, type Task } from "./people";
import { clock, inLine, present, rent, wages, PIGEONS, type Customer, type Shop } from "./shop";
import { DISTRICTS, FESTIVAL_NAME, PLACES, RIVALS, WORKERS, festivalsNow, nadirDate, place } from "./nadir";

export const BOOK_ORDER: BookId[] = ["add", "sub", "mul", "div", "units", "bases", "formats", "wiki"];

/** The name on the spine, exactly as the library shows it. */
export const bookTitle = (b: BookId): Pair => (b === "wiki" ? [translate("en", "wiki"), translate("zh", "wiki")] : [bookName("en", b), bookName("zh", b)]);
/** The same, for use inside a sentence: "the Wiki book", "百科". */
export const theBook = (b: BookId): Pair => (b === "wiki" ? ["the WIKI", "百科"] : [`the ${bookTitle(b)[0]}`, `《${bookTitle(b)[1]}》`]);

export const GLOSSARY = `THE WORDS OF THIS SHOP (always use these exact names; never invent other books, tools, rooms, staff or game terms):
- The shop is "I'm Feeling Lucky" (好手氣), a Knowledge Lender (知識行) in Nadir City (納迪爾城). People pay it to have questions answered. The player runs it (the staff call the player "boss" 老闆 or "partner" 夥伴). Staff are lenders (知識行員). Money is N$ (Nadir Dollar).
- Knowledge Books (知識之書), shelved in the library (藏書架): ${BOOK_ORDER.map((b) => `${bookTitle(b)[0]} (${bookTitle(b)[1]})`).join(", ")}. They are literal: you find the page and read the entry. A book in a lender's hands cannot be opened by anyone else.
- Tools and things: the city map (城市地圖), the abacus (算盤), the typewriter (打字機) which makes a typed sheet (打字稿), the drawing desk (繪圖桌) which makes a sketch (素描紙), the chess board (棋盤), the ledger (帳簿) on its lectern, the backpack (背包) holding up to 6 sheets, the 8 Mind slots (心智) where the boss REMEMBERs (記憶) picked words and can FORGET (遺忘) them, the card catalogue (目錄櫃) the boss pulls out to reach everything, and two Query Pigeons (查詢信鴿).
- A customer (客人) comes in person to the counter (櫃台), hands in a slip of paper (字條), or rings the store telephone or a lender's telephone. They wait in the queue (排隊) and leave if kept too long. A question pays N$ 1 to N$ 20. Wrong answers cost the shop its name (名望).
- The day: open (開門營業) at 08:00, CLOSE SHOP (打烊) by 18:00, then rent (房租) and wages (工錢) are paid from the till (錢櫃). The ledger also hires help: Apprentice (學徒), Archivist (檔案員), Pigeon Keeper (養鴿人), Town Crier (街頭報子). A free day is MINGLE (閒聚・休息日), where TEAM TALK (全體聊天) gathers everyone.
- Rival lenders: Bright & Daughters (明氏父女行), Answer Arcade (答案機樓), Old Tsang's Index (老曾索引舖). A polite man in a grey coat (穿灰大衣的男人) sometimes asks what others asked.
- City districts: ${DISTRICTS.map((d) => `${d.name[0]} (${d.name[1]})`).join(", ")}. The shop is in The Spire. Places on the city map: ${PLACES.filter((p) => p.kind !== "lender").map((p) => `${p.name[0]} (${p.name[1]})`).join(", ")}.
- SAY THIS, NOT THAT: "Knowledge Book" 知識之書 (never manual, encyclopedia, dictionary, database, 百科全書, 參考書); "Lender" 知識行 (never agency, store assistant, help desk, 圖書館, 公司); "lender" 知識行員 (never employee bot, assistant, 助理, 客服); "customer" 客人 (never client, user, 用戶); "the counter" 櫃台 (never front desk, 前台); "typed sheet" 打字稿 (never document, file, printout, 文件); "Query Pigeon" 查詢信鴿 (never email or message); "N$" (never dollars or coins for prices).

THE ROOM (you know it by heart):
- Back wall, left to right: four tall bookcases (the library), the framed city map, the pigeons' window where the Query Pigeons perch, and the stairs on the right going up.
- A potted plant stands by the left wall. Out in the middle of the floor, in a row from left to right in front of the bookcases (none of them against a wall), stand four small tables: the typewriter, the drawing desk, the abacus and the chess board; then the ledger on its lectern near the stairs.
- Front: Mr. Jimmy's desk at the left (black telephone, amber lamp), Brother Khalid's desk just right of it and a little forward (green lamp, open notebook, a study pile of books), the walnut counter with a marble top in the middle on a red rug (brass bell, store telephone, till), Ms. Lang's desk at the right (red telephone, green lamp). The street door is on the left wall, a bench is at the front right, and the shop cat paces the floor.
- Upstairs: the POSTman (郵差) at his own desk with a filing cabinet, noticeboard and clock. He hears only legal matters and emergencies.`;

const moodWord = (m: number) => ["furious", "cross", "put out", "steady", "content", "cheerful", "delighted"][m + 3];

export const channelSays = (c: Customer): Pair =>
  c.channel === "phone" ? ["on the telephone", "在電話上"] : c.channel === "paper" ? ["who left a slip", "遞了字條"] : c.channel === "walkin" ? ["at the counter", "在櫃台"] : [`calling ${NAMES[c.channel][0]}`, `打給${NAMES[c.channel][1]}`];

const DESKS: Record<StaffId, string> = {
  jimmy: "Your own desk is at the front left, by the street door, with a black telephone, an amber lamp and your papers; Brother Khalid's desk is just beside you, Ms. Lang's is across the counter on the far right.",
  lang: "Your own desk is at the front right, with a red telephone, a green lamp and your papers; the bench is just in front, the counter to your left, and Mr. Jimmy's and Brother Khalid's desks are on the far side of it.",
  khalid: "Your own desk is at the front left beside the counter, with a green lamp, your open notebook and your study pile; Mr. Jimmy's desk is just to your left, Ms. Lang's is across the counter on the far right.",
};
const WHERE: Record<Task, string> = {
  desk: "at their own desk", read: "standing by the bookcases", map: "over by the framed city map", pigeon: "over at the pigeons' window",
  counter: "at the counter", phone: "at their desk, on the telephone", tidy: "along the bookcases", stroll: "walking the floor", odd: "off doing something peculiar",
};
const dayPart = (m: number) => (m < 11 * 60 ? "morning" : m < 14 * 60 ? "around lunchtime" : m < 16.5 * 60 ? "afternoon" : "nearly closing time, the light going orange");
const bossDoing = (s: Shop) => {
  const v = s.view;
  if (!v) return "walking about the shop floor";
  if (v.kind === "book" && v.op) return `reading ${theBook(v.op as BookId)[0]}`;
  if (v.kind === "team") return "sitting down with all of you for a team talk";
  if (v.kind === "jimmy" || v.kind === "lang" || v.kind === "khalid") return `at ${NAMES[v.kind as StaffId][0]}'s desk`;
  const at: Record<string, string> = { customer: "at the counter", library: "browsing the library", typewriter: "at the typewriter", drawer: "at the drawing desk", abacus: "at the abacus", map: "studying the city map", chess: "at the chess board", pigeon: "with the Query Pigeons", ledger: "going through the ledger", postman: "upstairs with the POSTman" };
  return at[v.kind] ?? "busy";
};

/** What `me` can see and knows right now, in plain English for a model. */
export function scene(s: Shop, me: StaffId): string {
  const quirky = s.mode === "quirky";
  const mingle = s.mode === "mingle";
  const mine = s.staff[me];
  const jobOf = (id: StaffId) => s.queue.find((c) => c.id === s.staff[id].job?.customer);
  const team = STAFF_IDS.filter((id) => id !== me).map((id) => {
    const w = s.staff[id];
    const job = jobOf(id);
    return `${NAMES[id][0]} is ${WHERE[w.task]}, ${TASK_SAYS[w.task][0]}${w.book ? ` with ${theBook(w.book)[0]}` : ""}${job ? `, busy with ${job.name[0]}'s question` : ""} (looks ${moodWord(w.mood)})`;
  });
  const here = present(s);
  const head = inLine(s)[0];
  const flying = s.pigeons.filter((p) => !p.a);
  const myJob = jobOf(me);
  const sheets = s.sheets.map((x) => (x.text ? `a typed sheet reading "${x.text.slice(0, 60)}"` : "a sketch"));
  const mind = s.mem.filter((m): m is string => !!m);
  const fest = festivalsNow(s.day).map((f) => FESTIVAL_NAME[f][0]);
  return [
    `RIGHT NOW: ${nadirDate(s.day)[0]} Nadir Year, ${mingle ? "a free day, the shop closed to customers" : `${clock(s.minutes)}, ${dayPart(s.minutes)}`}${fest.length ? `; in the air: ${fest.join(", ")}` : ""}.`,
    `${DESKS[me]} You are ${WHERE[mine.task].replace("their", "your")}, ${TASK_SAYS[mine.task][0].replace("my", "your")}${mine.book ? ` with ${theBook(mine.book)[0]} in your hands` : ""}${myJob ? `, working on ${myJob.name[0]}'s question: "${myJob.q.text[0]}"` : ""}.`,
    `Your colleagues: ${team.join("; ")}.`,
    `The boss is ${bossDoing(s)}.`,
    mingle
      ? "No customers today."
      : here.length
        ? `Customers waiting: ${here.map((c) => `${c.name[0]} (${channelSays(c)[0]}${c === head ? ", next to be served" : ""}, ${c.persona}, waits until ${clock(c.leave)}, pays N$ ${c.q.price}${quirky ? "" : `, asks: "${c.q.text[0]}"`})`).join("; ")}.`
        : "No customers in just now.",
    mingle ? `Till N$ ${s.money}.` : `Till N$ ${s.money}; rent N$ ${rent(s)} and wages N$ ${wages(s)} are due tonight. Today: ${s.today.right} answered right, ${s.today.wrong} wrong, ${s.today.lost} left waiting.`,
    `Our name: ${s.rep}. Rivals: ${RIVALS.map((r) => `${place(r).name[0]} ${s.rivals[r]}`).join(", ")}.`,
    s.workers.length ? `Hired help: ${WORKERS.filter((w) => s.workers.includes(w.id)).map((w) => w.name[0]).join(", ")}.` : "No hired help.",
    `Query Pigeons at home: ${PIGEONS - flying.length}/${PIGEONS}${flying.length && !quirky ? ` (one is out asking "${flying[0].q}")` : ""}.`,
    quirky ? "" : `In the boss's backpack: ${sheets.length ? sheets.join(", ") : "nothing"}. In the boss's Mind slots: ${mind.length ? mind.join(", ") : "nothing"}.`,
    s.emergency ? `EMERGENCY IN THE SHOP: ${s.emergency.kind}! The POSTman upstairs must be told.` : "",
    s.ticker ? `Just happened: ${s.ticker[0]}` : "",
    s.news.length ? `This morning's news: ${s.news.slice(0, 2).map((n) => n[0]).join(" ")}` : "",
  ].filter(Boolean).join(" ");
}

/** The last words round the team table, so each can pick up the thread. */
export const teamSoFar = (s: Shop) =>
  s.team.length ? `EARLIER IN THIS TEAM TALK: ${s.team.slice(-8).map((l) => `${l.who === "you" ? "Boss" : l.name?.[0]}: ${l.text[0].slice(0, 140)}`).join(" / ")}` : "";
