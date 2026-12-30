// Is what was said (or written) the right answer? Wording is free: "50 km",
// "50 kilometers" and "The answer is 50 kilometres." all count. A number that
// needs a unit is still only half an answer without it.
import { canonical } from "./locale";
import { unmark } from "./mark";

const WORDS: [RegExp, string][] = [
  [/centimet(re|er)s?|公分|厘米/g, "cm"], [/millimet(re|er)s?|毫米|公釐/g, "mm"], [/millilit(re|er)s?|毫升/g, "ml"], [/kilomet(re|er)s?|公里/g, "km"],
  [/kilograms?|\bkilos?\b|公斤|千克/g, "kg"], [/met(re|er)s?\b|公尺/g, "m"], [/lit(re|er)s?\b|公升/g, "l"],
  [/grams?\b|公克/g, "g"], [/minutes?|\bmins\b|分鐘/g, "min"], [/hours?\b|\bhrs?\b|小時/g, "h"], [/\binch(es)?|英寸/g, "in"],
  [/\bfeet\b|\bfoot\b|英尺/g, "ft"], [/\bmiles?\b|英里/g, "mi"], [/\byards?\b/g, "yd"], [/\bpounds?\b/g, "lb"], [/\bdays?\b/g, "d"],
  [/degrees?\s*(celsius|centigrade|c\b)|celsius|℃|攝氏/g, "°c"],
];

const flat = (s: string) => {
  let out = canonical(unmark(s)).normalize("NFKC").toLowerCase().replace(/n\$/g, "").replace(/(\d),(?=\d{3})/g, "$1");
  for (const [re, to] of WORDS) out = out.replace(re, to);
  return out.trim();
};

/** The polite words people put in front of an answer. */
const FILLER = /^(?:(?:well|so|ah|oh|um|hmm|yes|sure)[,.!\s]+|(?:i\s+(?:think|believe|reckon|would say)|my answer is)\s*(?:that\s+)?|(?:the\s+)?(?:correct\s+)?(?:answer|result|total|it|that)(?:'s|\s+is|\s+would be|\s+will be|\s+should be|\s+comes to|\s+equals)\s*:?\s*|(?:about|around|exactly|roughly)\s+|(?:我想|我覺得)?(?:答案|結果)?(?:應該|大約|大概)?(?:是|為|係)[:：]?\s*|答案[:：]\s*)/;
const unfilled = (s: string) => {
  let out = s;
  for (let i = 0; i < 4; i++) out = out.replace(FILLER, "");
  return out;
};

export function normalise(s: string) {
  return unfilled(flat(s)).replace(/[\s"'“”「」]+/g, "").replace(/[.。!！?？]+$/, "");
}

const measure = (s: string) => {
  const m = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(s);
  return m ? { n: Number(m[1]), unit: m[2] } : null;
};
const numbers = (s: string) => [...s.matchAll(/(-?\d+(?:\.\d+)?)\s*([a-z°µ/²³%]+|[\u2e80-\u9fff]+)?/g)].map((m) => ({ n: Number(m[1]), unit: m[2] ?? "" }));
const NEGATED = /\bnot\b|n't\b|不是|並非/;

export function judge(answer: string, accept: string[], question = "") {
  if (!accept.length) return true;
  const given = normalise(answer);
  if (!given) return false;
  const said = unfilled(flat(answer));
  return accept.some((a) => {
    const want = normalise(a);
    if (want === given) return true;
    const w = measure(want);
    if (w) {
      if (NEGATED.test(said)) return false;
      const found = numbers(said);
      const fits = (g: { n: number; unit: string }) => Math.abs(g.n - w.n) < 0.005 && (!w.unit || g.unit === w.unit || (/[\u2e80-\u9fff]/.test(w.unit) && g.unit.startsWith(w.unit)));
      // a sentence may repeat the question's own numbers, but not offer others
      const asked = numbers(flat(question)).map((x) => x.n);
      return found.some(fits) && found.every((g) => fits(g) || asked.includes(g.n));
    }
    // a short sentence around the right word is fine: "it is a goat"
    const plain = a.toLowerCase();
    const loose = unfilled(answer.toLowerCase().trim());
    if (/[\u2e80-\u9fff]/.test(plain)) return loose.includes(plain) && loose.length <= plain.length + 6 && !NEGATED.test(loose);
    return plain.length > 1 && loose.length <= plain.length + 24 && new RegExp(`(^|[^a-z0-9])${plain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(loose) && !NEGATED.test(loose);
  });
}
