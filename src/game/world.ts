// The words of this shop, and what is going on in it right now. Every mind that
// speaks (by model or offline) takes its vocabulary from here, so a lender never
// talks about things the Lender does not have.
import { bookName, translate, type Pair } from "./i18n";
import { NAMES, STAFF_IDS, TASK_SAYS, type BookId, type StaffId } from "./people";
import { clock, inLine, present, PIGEONS, type Customer, type Shop } from "./shop";
import { nadirDate } from "./nadir";

export const BOOK_ORDER: BookId[] = ["add", "sub", "mul", "div", "units", "bases", "formats", "wiki"];

/** The name on the spine, exactly as the library shows it. */
export const bookTitle = (b: BookId): Pair => (b === "wiki" ? [translate("en", "wiki"), translate("zh", "wiki")] : [bookName("en", b), bookName("zh", b)]);
/** The same, for use inside a sentence: "the Wiki book", "百科". */
export const theBook = (b: BookId): Pair => (b === "wiki" ? ["the WIKI", "百科"] : [`the ${bookTitle(b)[0]}`, `《${bookTitle(b)[1]}》`]);

export const GLOSSARY = `THE WORDS OF THIS SHOP (always use these exact names; never invent other books, tools, rooms, staff or game terms):
- The shop is "I'm Feeling Lucky" (好手氣), a Knowledge Lender (知識行) in Nadir City (納迪爾城). The player runs it (the staff call the player "boss" 老闆 or "partner" 夥伴). Staff are lenders (知識行員). Money is N$ (Nadir Dollar).
- Knowledge Books (知識之書), shelved in the library (藏書架): ${BOOK_ORDER.map((b) => `${bookTitle(b)[0]} (${bookTitle(b)[1]})`).join(", ")}. A book in a lender's hands cannot be opened by anyone else.
- Tools: the city map (城市地圖), the abacus (算盤), the typewriter (打字機) which makes a typed sheet (打字稿), the drawing desk (繪圖桌), the chess board (棋盤), the ledger (帳簿) on its lectern, the backpack (背包) for sheets, the Mind slots (心智) where picked words are remembered, and the two Query Pigeons (查詢信鴿) by the pigeons' window.
- Room: the counter (櫃台) with a bell and the store telephone at the front on a red rug; four bookcases on the back wall beside the framed city map and the window; Mr. Jimmy's desk on the left, Brother Khalid's desk (with his study pile) next to it, Ms. Lang's desk on the right; a bench, a potted plant and a shop cat; stairs up to the POSTman (郵差), who sits at his own desk upstairs and hears only legal matters and emergencies.
- Customers arrive 08:00–18:00 on working days: at the counter, with a slip of paper (字條), or by telephone. Rent and wages are paid at closing. A free day is MINGLE (閒聚・休息日), where TEAM TALK (全體聊天) gathers everyone.
- Rival lenders: Bright & Daughters (明氏父女行), Answer Arcade (答案機樓), Old Tsang's Index (老曾索引舖). A polite man in a grey coat (穿灰大衣的男人) sometimes asks what others asked.`;

const moodWord = (m: number) => ["furious", "cross", "put out", "steady", "content", "cheerful", "delighted"][m + 3];

export const channelSays = (c: Customer): Pair =>
  c.channel === "phone" ? ["on the telephone", "在電話上"] : c.channel === "paper" ? ["who left a slip", "遞了字條"] : c.channel === "walkin" ? ["at the counter", "在櫃台"] : [`calling ${NAMES[c.channel][0]}`, `打給${NAMES[c.channel][1]}`];

/** What `me` can see from their desk, in plain English for a model. */
export function scene(s: Shop, me: StaffId): string {
  const team = STAFF_IDS.filter((id) => id !== me).map((id) => {
    const w = s.staff[id];
    return `${NAMES[id][0]} is ${TASK_SAYS[w.task][0]}${w.book ? ` with ${theBook(w.book)[0]}` : ""} (${moodWord(w.mood)})`;
  });
  const here = present(s);
  const head = inLine(s)[0];
  const out = s.pigeons.filter((p) => !p.a).length;
  const mine = s.staff[me];
  return [
    `RIGHT NOW: ${nadirDate(s.day)[0]}, ${s.mode === "mingle" ? "a free day" : `${clock(s.minutes)}`}. Till N$ ${s.money}. Reputation ${s.rep}/100.`,
    `You are ${NAMES[me][0]}, ${TASK_SAYS[mine.task][0]}${mine.book ? ` with ${theBook(mine.book)[0]}` : ""}.`,
    `Around you: ${team.join("; ")}.`,
    s.mode === "mingle" ? "No customers today." : here.length ? `Customers: ${here.map((c) => `${c.name[0]} (${channelSays(c)[0]}${c === head ? ", next to be served" : ""})`).join(", ")}.` : "No customers in just now.",
    `Query Pigeons at home: ${PIGEONS - out}/${PIGEONS}. Sheets in the boss's backpack: ${s.sheets.length}.`,
  ].join(" ");
}
