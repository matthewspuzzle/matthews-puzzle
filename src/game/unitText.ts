// Finds the unit symbols inside running text, so that they can be set in bold.
// Only how text looks is decided here: nothing the game compares or stores changes.
import { CATEGORIES, symbol, variants } from "./units";
import { MARK, MARKED, PLAIN_MARK } from "./mark";

export type Span = [start: number, end: number];

const ALL = new Set<string>();
for (const c of CATEGORIES) for (const v of variants(c)) for (const l of ["en", "zh"] as const) ALL.add(symbol(v, l));
// N$, the Nadir Dollar, is set in bold like any other unit
["℃", "℉", "N$"].forEach((s) => ALL.add(s));
// micro typed with the Greek letter (μ) is the same symbol as with the micro sign (µ)
for (const s of [...ALL]) if (s.includes("µ")) ALL.add(s.replace("µ", "μ"));
const LONGEST = Math.max(...[...ALL].map((s) => s.length));

/** Symbols that cannot be mistaken for a word or a letter, so they need no number in front. */
const PLAIN = new Set((
  "mm cm km µm μm nm mg kg µg μg °C °F ℃ ℉ m² m³ cm² cm³ km² km³ mm² mm³ m/s km/h m/s² mph ft ft² ft³ lb oz " +
  "N$ Hz kHz MHz GHz mL µL kPa MPa hPa kWh kcal kB MB GB TB KiB MiB GiB Å ppm ppb ‰ % °"
).split(" "));

/** Symbols that are English words too: a number must lead, and no further word may follow. */
const WORDS = new Set("a in as at are ha ma e do be me an ad mo cup hand sun ken ri li chi cord score".split(" "));

const CJK = /[\u2e80-\u9fff\uff00-\uffef]/;
/** What may stand right before a symbol, and right after it. */
const BEFORE = /[\s\d⁰¹²³⁴⁵⁶⁷⁸⁹(（/=+×÷→≈“"'「\u2e80-\u9fff\uff00-\uffef]/;
const AFTER = /[\s.,;:!?)）”"'」=+×÷→/…\-\u2e80-\u9fff\uff00-\uffef]/;
/** Written this close to a number, these are ordinals or "3D". */
const SUFFIX = /^(st|nd|rd|th|D)$/;
/** "90s" and "1990s" are decades; "600s" is six hundred seconds. */
const DECADE = /(?<![\d.,])([12]\d)?\d0$/;
/** Times run together, as in "1h30min". */
const RUN_ON = /^(wk|d|h|min|s)$/;

// single letters and the like picked up from a place where they were units,
// so that "in" taken from "6 in" is still a unit on its own in the mind
const KEY = "mp-bare-units";
const bare = new Set<string>((() => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]; } catch { return []; }
})());

/** Told what a picked word was where it stood. */
export function notePick(word: string, isUnit: boolean) {
  if (PLAIN.has(word) || !ALL.has(word) || bare.has(word) === isUnit) return;
  if (isUnit) bare.add(word);
  else bare.delete(word);
  try { localStorage.setItem(KEY, JSON.stringify([...bare])); } catch { /* storage unavailable */ }
}

export function unitSpans(text: string): Span[] {
  // letters among the digits of another base are never units
  if (text.includes(MARK) || text.includes(PLAIN_MARK)) {
    let at = 0;
    return text.split(MARKED).flatMap((part, i) => {
      const start = at;
      at += part.length;
      return i % 2 ? [] : findSpans(part).map(([a, b]): Span => [a + start, b + start]);
    });
  }
  return findSpans(text);
}

function findSpans(text: string): Span[] {
  if (PLAIN.has(text) || bare.has(text)) return [[0, text.length]];
  const spans: Span[] = [];
  for (let i = 0; i < text.length; i++) {
    if (i > 0 && !BEFORE.test(text[i - 1])) continue;
    for (let n = Math.min(LONGEST, text.length - i); n > 0; n--) {
      const s = text.slice(i, i + n);
      const end = i + n;
      const runOn = RUN_ON.test(s) && /\d/.test(text[i - 1] ?? "") && /\d/.test(text[end] ?? "");
      if (!ALL.has(s) || (end < text.length && !AFTER.test(text[end]) && !runOn)) continue;
      if (!isUnit(text, i, end, s, spans.length > 0)) continue;
      spans.push([i, end]);
      i = end - 1;
      break;
    }
  }
  return spans;
}

function isUnit(text: string, start: number, end: number, s: string, seen: boolean) {
  if (PLAIN.has(s)) return true;
  const lead = text.slice(0, start);
  const rest = text.slice(end);
  const numbered = /[\d⁰¹²³⁴⁵⁶⁷⁸⁹]\s*$/.test(lead);
  // "500 cm in m": what a quantity is turned into
  const target = seen && /(\s(into|to|in)\s|→\s*|=\s*\?\s*|換算成\s*|換成\s*)$/.test(lead);
  if (!numbered && !target) return false;
  // "9 Ms. Lang" is a lady, not nine megaseconds
  if (s === "Ms" && /^\.\s*[A-Z]/.test(rest)) return false;
  if (/\d$/.test(lead) && (SUFFIX.test(s) || (s === "s" && DECADE.test(lead)))) return false;
  // Chinese measure words run straight on into what they count
  if (CJK.test(s[0]) && CJK.test(rest[0] ?? "")) return false;
  if (WORDS.has(s) && /^(\s+(?!(into|to|in)\b)\p{L}|\.m)/u.test(rest) && !/^\s+[\u2e80-\u9fff]/.test(rest)) return false;
  return true;
}
