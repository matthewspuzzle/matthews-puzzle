// The Number Bases and Number Formats Books. Every value is an exact fraction of
// whole numbers, so integers run as long as they need to; only what comes after
// the point is rounded, to ten places.
import { format } from "./num";
import { MARK } from "./mark";
import { sup } from "./units";

export type Ratio = [num: bigint, den: bigint];
export type Written = { value: string; exact: boolean };

const PLACES = 10;
const absolute = (v: bigint) => (v < 0n ? -v : v);
const pow10 = (n: number) => 10n ** BigInt(n);
/** Nearest whole number to n/d, halves away from zero. Both are positive or zero. */
const near = (n: bigint, d: bigint) => (n * 2n + d) / (d * 2n);

// ---------------------------------------------------------- bases
export const MAX_BASE = 64;
/** 0–9, then A–Z (10–35), a–z (36–61), + (62) and / (63). */
export const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/";
/** Base 1 is tally marks; past this many, a page could not hold them. */
export const UNARY_LIMIT = 10000n;

/** "₍₁₆₎", set after a number to name its base. */
export const subscript = (base: number) => `₍${[...String(base)].map((c) => "₀₁₂₃₄₅₆₇₈₉"[Number(c)]).join("")}₎`;

function wholeIn(n: bigint, base: number): string {
  if (base <= 36) return n.toString(base).toUpperCase();
  const out: string[] = [];
  const b = BigInt(base);
  do {
    out.push(DIGITS[Number(n % b)]);
    n /= b;
  } while (n > 0n);
  return out.reverse().join("");
}

export type BaseForm = Written | { value: null; why: "noUnary" | "tooLong" };

export function toBase([n, d]: Ratio, base: number): BaseForm {
  const sign = n < 0n ? "-" : "";
  const size = absolute(n);
  if (base === 1) {
    // tally marks count whole things only, and there is no mark for none
    if (size === 0n || size % d !== 0n) return { value: null, why: "noUnary" };
    if (size / d > UNARY_LIMIT) return { value: null, why: "tooLong" };
    return { value: sign + "1".repeat(Number(size / d)), exact: true };
  }
  const step = BigInt(base) ** BigInt(PLACES);
  const scaled = near(size * step, d);
  let frac = scaled % step === 0n ? "" : wholeIn(scaled % step, base).padStart(PLACES, "0");
  frac = frac.replace(/0+$/, "");
  return {
    value: `${scaled === 0n ? "" : sign}${wholeIn(scaled / step, base)}${frac ? `.${frac}` : ""}`,
    exact: (size * step) % d === 0n,
  };
}

/** Reads "-FF.8" in the given base, or null if it is not written in that base. */
export function fromBase(text: string, base: number): Ratio | null {
  const m = /^([-−]?)([0-9A-Za-z+/]+)(?:\.([0-9A-Za-z+/]+))?$/.exec(text);
  if (!m) return null;
  // up to base 36 there is one case of letters, so either may be typed
  const read = (s: string) => (base <= 36 ? s.toUpperCase() : s);
  const whole = read(m[2]);
  const frac = read(m[3] ?? "");
  let n = 0n;
  if (base === 1) {
    if (frac || !/^1+$/.test(whole)) return null;
    n = BigInt(whole.length);
    return [m[1] ? -n : n, 1n];
  }
  for (const c of whole + frac) {
    const v = DIGITS.indexOf(c);
    if (v < 0 || v >= base) return null;
    n = n * BigInt(base) + BigInt(v);
  }
  return [m[1] ? -n : n, BigInt(base) ** BigInt(frac.length)];
}

/** A result as it is stored in the mind: digits of another base are never grouped or read as units. */
export const asEntry = (value: string, base: number) => (base !== 10 && /[A-Za-z]|\d{4}/.test(value) ? MARK + value : value);

// ---------------------------------------------------------- formats
export const FORMATS = ["engineering", "scientific", "roman", "abbreviated", "percentage"] as const;
export type FormatId = (typeof FORMATS)[number];

/** Plain digits: the whole part in full, the fraction to ten places. */
export function decimal([n, d]: Ratio): Written {
  const top = absolute(n) * pow10(PLACES);
  const q = near(top, d);
  return { value: format(n < 0n ? -q : q), exact: top % d === 0n };
}

/** The power of ten of the leading digit of n/d (both above zero). */
function magnitude(n: bigint, d: bigint) {
  let e = String(n).length - String(d).length;
  if (e >= 0 ? n < d * pow10(e) : n * pow10(-e) < d) e--;
  return e;
}

/** n/d ÷ 10^e, rounded to ten places, in fixed point. */
function mantissa(n: bigint, d: bigint, e: number) {
  const top = n * pow10(PLACES + Math.max(0, -e));
  const bottom = d * pow10(Math.max(0, e));
  return { q: near(top, bottom), exact: top % bottom === 0n };
}

/** `step` 1 is scientific notation, 3 is engineering notation. */
function powers([n, d]: Ratio, step: 1 | 3, lowest = -Infinity, highest = Infinity) {
  const size = absolute(n);
  let e = size === 0n ? 0 : Math.max(lowest, Math.min(highest, Math.floor(magnitude(size, d) / step) * step));
  let m = mantissa(size, d, e);
  // rounding may carry 9.99999999999 up to the next power
  if (m.q >= pow10(step + PLACES) && e + step <= highest) {
    e += step;
    m = mantissa(size, d, e);
  }
  return { text: format(n < 0n ? -m.q : m.q), e, exact: m.exact };
}

const PREFIX: Record<number, string> = {
  [-12]: "p", [-9]: "n", [-6]: "µ", [-3]: "m", 0: "", 3: "k", 6: "M", 9: "G", 12: "T", 15: "P", 18: "E", 21: "Z", 24: "Y", 27: "R", 30: "Q",
};

export const power10 = (x: Ratio, step: 1 | 3): Written => {
  const p = powers(x, step);
  return { value: `${p.text} × 10${sup(p.e)}`, exact: p.exact };
};

/** "1.5 M": the number and its prefix symbol. */
export function abbreviated(x: Ratio): { number: string; symbol: string; exact: boolean } {
  const p = powers(x, 3, -12, 30);
  return { number: p.text, symbol: PREFIX[p.e], exact: p.exact };
}

export const percentage = ([n, d]: Ratio): Written => decimal([n * 100n, d]);

// ---------------------------------------------------------- Roman numerals
/** A run of letters under `bars` vinculums, each of which multiplies by a thousand. */
export type Numeral = { letters: string; bars: number };

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];
const small = (n: number) => ROMAN.reduce((out, [v, s]) => {
  while (n >= v) { out += s; n -= v; }
  return out;
}, "");

/** Up to 3999 is written plainly; above, the thousands go under a bar. */
function whole(n: bigint, bars: number, out: Numeral[]): string {
  if (n < 4000n) {
    const letters = small(Number(n));
    if (letters) out.push({ letters, bars });
    return letters;
  }
  const high = whole(n / 1000n, bars + 1, out);
  return `[${high}]bar${whole(n % 1000n, bars, out)}`;
}

/**
 * Fractions are Roman twelfths: S is a half and each · is one twelfth.
 * `text` is the typed form, with "[X]bar" standing for a barred X.
 */
export function roman([n, d]: Ratio): { parts: Numeral[]; text: string; exact: boolean } {
  const size = absolute(n) * 12n;
  const twelfths = near(size, d);
  const exact = size % d === 0n;
  if (twelfths === 0n) return { parts: [{ letters: "Nulla", bars: 0 }], text: "Nulla", exact };
  const parts: Numeral[] = [];
  let text = whole(twelfths / 12n, 0, parts);
  const f = Number(twelfths % 12n);
  const fraction = (f >= 6 ? "S" : "") + "·".repeat(f % 6);
  if (fraction) {
    parts.push({ letters: fraction, bars: 0 });
    text += fraction;
  }
  if (n < 0n) {
    parts.unshift({ letters: "-", bars: 0 });
    text = `-${text}`;
  }
  return { parts, text, exact };
}
