// Exact arithmetic: arbitrary-size integers, at most 10 decimal places.
// A value is a BigInt counted in units of 0.0000000001.
export type Op = "add" | "sub" | "mul" | "div";

export const PLACES = 10;
export const ONE = 10_000_000_000n;
/** The mind alone handles operands from -20 to 20. */
export const MIND_LIMIT = 20n * ONE;

export const SIGN: Record<Op, string> = { add: "+", sub: "−", mul: "×", div: "÷" };

const abs = (v: bigint) => (v < 0n ? -v : v);

/** n / d, rounded half away from zero. */
function round(n: bigint, d: bigint) {
  const q = (abs(n) * 2n + abs(d)) / (abs(d) * 2n);
  return (n < 0n) !== (d < 0n) ? -q : q;
}

export function calc(op: Op, a: bigint, b: bigint): { value: bigint; exact: boolean } | null {
  if (op === "add") return { value: a + b, exact: true };
  if (op === "sub") return { value: a - b, exact: true };
  if (op === "mul") return { value: round(a * b, ONE), exact: (a * b) % ONE === 0n };
  if (b === 0n) return null;
  return { value: round(a * ONE, b), exact: (a * ONE) % b === 0n };
}

export function format(v: bigint, full = false) {
  const a = abs(v);
  let frac = String(a % ONE).padStart(PLACES, "0");
  if (!full) frac = frac.replace(/0+$/, "");
  return `${v < 0n ? "-" : ""}${a / ONE}${frac ? "." + frac : ""}`;
}

export function parse(text: string): bigint | null {
  const m = /^(-?)(\d+)(?:\.(\d{1,10}))?$/.exec(text);
  if (!m) return null;
  const v = BigInt(m[2]) * ONE + BigInt((m[3] ?? "").padEnd(PLACES, "0"));
  return m[1] ? -v : v;
}

export const inMind = (v: bigint) => abs(v) <= MIND_LIMIT;
