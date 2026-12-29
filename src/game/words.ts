// One rule for picking up words everywhere: notes, doors, typed paper and pigeon letters.
// The space is the only separator. One press takes the word alone; two quick
// presses take the whole token, punctuation and symbols included.
export type Token = { show: string; value: string };

export function tokenize(text: string): Token[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ show: w, value: w }));
}

/** A token split around its word. A sign in front of a number belongs to the number. */
export function split(token: string) {
  const m = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/su.exec(token);
  let [before, word, after] = m ? [m[1], m[2], m[3]] : ["", token, ""];
  // a token of symbols only, such as "+" or "×", is its own word
  if (!word) return { before: "", word: token, after: "" };
  if (/^\p{N}/u.test(word) && /[-−]$/.test(before)) {
    word = before.slice(-1) + word;
    before = before.slice(0, -1);
  }
  return { before, word, after };
}

const WIDE = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
/** Several picked words become one entry, in the order picked. Chinese takes no spaces. */
export const joinWords = (words: string[]) =>
  words.reduce((out, w) => (!out ? w : WIDE.test(out.slice(-1)) && WIDE.test(w[0]) ? out + w : `${out} ${w}`), "");
