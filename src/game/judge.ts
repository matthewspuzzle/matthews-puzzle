// Is the sheet on the counter the right answer? A number that needs a unit is
// only half an answer without it.
import { canonical } from "./locale";
import { unmark } from "./mark";

const WORDS: [RegExp, string][] = [
  [/centimet(re|er)s?|公分|厘米/g, "cm"], [/millilit(re|er)s?|毫升/g, "ml"], [/kilomet(re|er)s?|公里/g, "km"],
  [/kilograms?|kilos?|公斤|千克/g, "kg"], [/met(re|er)s?|公尺/g, "m"], [/lit(re|er)s?|公升/g, "l"],
  [/grams?|公克/g, "g"], [/minutes?|mins|分鐘/g, "min"], [/hours?|hrs?|小時/g, "h"], [/inch(es)?|英寸/g, "in"],
  [/feet|foot|英尺/g, "ft"], [/degreescelsius|celsius|℃|攝氏/g, "°c"],
];

export function normalise(s: string) {
  let out = canonical(unmark(s)).normalize("NFKC").toLowerCase().replace(/n\$/g, "").replace(/(\d),(?=\d{3})/g, "$1").replace(/[\s"'“”「」]+/g, "").replace(/[.。!！?？]+$/, "");
  for (const [re, to] of WORDS) out = out.replace(re, to);
  return out;
}

const measure = (s: string) => {
  const m = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(s);
  return m ? { n: Number(m[1]), unit: m[2] } : null;
};

export function judge(answer: string, accept: string[]) {
  if (!accept.length) return true;
  const given = normalise(answer);
  if (!given) return false;
  return accept.some((a) => {
    const want = normalise(a);
    if (want === given) return true;
    const w = measure(want);
    if (w) {
      const g = measure(given);
      // conversions may be rounded to two places; counts may carry a noun
      return !!g && Math.abs(g.n - w.n) < 0.005 && (w.unit ? g.unit === w.unit : !/\d/.test(g.unit));
    }
    // a short sentence around the right word is fine: "it is a goat"
    const plain = a.toLowerCase();
    const said = answer.toLowerCase();
    if (/[\u2e80-\u9fff]/.test(plain)) return said.includes(plain) && said.length <= plain.length + 6;
    return plain.length > 2 && said.length <= plain.length + 16 && new RegExp(`(^|[^a-z])${plain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z])`).test(said) && !/\bnot\b/.test(said);
  });
}
