// One rule for picking up words everywhere: notes, doors, typed paper and pigeon letters.
// The space is the only separator. A word keeps its punctuation and everything stuck to it.
export type Token = { show: string; value: string };

export function tokenize(text: string): Token[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ show: w, value: w }));
}

const WIDE = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
/** Several picked words become one entry, in the order picked. Chinese takes no spaces. */
export const joinWords = (words: string[]) =>
  words.reduce((out, w) => (!out ? w : WIDE.test(out.slice(-1)) && WIDE.test(w[0]) ? out + w : `${out} ${w}`), "");
