// What the characters remember, kept on this device across every game, and the
// questions already asked, so that none is asked twice.

export type Who = "jimmy" | "lang" | "khalid" | "postman";
type Mind = { notes: string[]; log: string[] };
type Memory = { minds: Record<Who, Mind>; asked: string[] };

const KEY = "kl-memory-v1";
const blank = (): Memory => ({ minds: { jimmy: { notes: [], log: [] }, lang: { notes: [], log: [] }, khalid: { notes: [], log: [] }, postman: { notes: [], log: [] } }, asked: [] });

let memory: Memory = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Memory | null;
    if (saved) return { minds: { ...blank().minds, ...saved.minds }, asked: saved.asked ?? [] };
  } catch { /* unreadable: start afresh */ }
  return blank();
})();
const keep = () => {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* storage unavailable */ }
};

export const recall = (who: Who) => memory.minds[who];
export function note(who: Who, text: string) {
  const mind = memory.minds[who];
  if (!text || mind.notes.includes(text)) return;
  mind.notes = [...mind.notes, text.slice(0, 160)].slice(-30);
  keep();
}
export function logLine(who: Who, speaker: string, text: string) {
  const mind = memory.minds[who];
  mind.log = [...mind.log, `${speaker}: ${text.slice(0, 200)}`].slice(-24);
  keep();
}

/** Numbers and all: two questions are alike when their words are. */
export const shape = (q: string) => q.toLowerCase().replace(/[^a-z0-9\u2e80-\u9fff]+/g, " ").trim();
export const askedBefore = (q: string) => memory.asked.includes(shape(q));
export const recentAsked = (n = 60) => memory.asked.slice(-n);
export function markAsked(q: string) {
  memory.asked = [...memory.asked.filter((x) => x !== shape(q)), shape(q)].slice(-300);
  keep();
}
