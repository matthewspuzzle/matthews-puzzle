// One rule for picking up words everywhere: notes, doors, typed paper and pigeon letters.
export type Token = { show: string; value: string };

const PUNCT_END = /[.,!?;:。，！？；：、"”')\]]+$/;
const PUNCT_START = /^["“'(\[]+/;
const QUANTITY = /^([≈~]?-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)([^\d\s.,^*/+=×÷\-]\S*)$/;
const CURRENCY = /^([$€£¥])(-?\d[\d,]*(?:\.\d+)?)$/;
const CJK = /[\u3400-\u9fff]/;

function segment(chunk: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: object) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  if (!CJK.test(chunk) || !Seg) return [chunk];
  const out: string[] = [];
  for (const { segment: s } of new Seg("zh-Hant", { granularity: "word" }).segment(chunk)) {
    if (PUNCT_END.test(s) && out.length && /^\p{P}+$/u.test(s)) out[out.length - 1] += s;
    else out.push(s);
  }
  return out;
}

function clean(raw: string): Token {
  const value = raw.replace(PUNCT_START, "").replace(PUNCT_END, "");
  return { show: raw, value: value || raw };
}

export function tokenize(text: string): Token[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .flatMap(segment)
    .flatMap((raw) => {
      const c = clean(raw);
      const money = CURRENCY.exec(c.value);
      if (money) return [clean(money[1]), clean(money[2])];
      const q = QUANTITY.exec(c.value);
      // "1st" or "3rd" are ordinals, not quantities
      if (q && !/^(st|nd|rd|th)$/i.test(q[2])) {
        const tail = raw.slice(raw.indexOf(c.value) + c.value.length);
        return [{ show: q[1], value: q[1] }, { show: q[2] + tail, value: q[2] }];
      }
      return [c];
    });
}

const WIDE = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
/** Several picked words become one entry, in the order picked. Chinese takes no spaces. */
export const joinWords = (words: string[]) =>
  words.reduce((out, w) => (!out ? w : WIDE.test(out.slice(-1)) && WIDE.test(w[0]) ? out + w : `${out} ${w}`), "");
