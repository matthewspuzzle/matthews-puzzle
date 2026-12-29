// Fixed point numbers (10 decimal places) used by the mind and the Knowledge Books.
export type Op = "add" | "sub" | "mul" | "div";
export const OPS: Op[] = ["add", "sub", "mul", "div"];
export const ONE = 10000000000n;
export const MIND_LIMIT = 20n * ONE;
export const SIGN: Record<Op, string> = { add: "+", sub: "−", mul: "×", div: "÷" };

export const abs = (v: bigint) => (v < 0n ? -v : v);

function roundDiv(a: bigint, b: bigint) {
  const q = (abs(a) * 2n + abs(b)) / (abs(b) * 2n);
  return a < 0n !== b < 0n ? -q : q;
}

export function compute(op: Op, a: bigint, b: bigint): { value: bigint; exact: boolean } | null {
  if (op === "add") return { value: a + b, exact: true };
  if (op === "sub") return { value: a - b, exact: true };
  if (op === "mul") return { value: roundDiv(a * b, ONE), exact: (a * b) % ONE === 0n };
  if (b === 0n) return null;
  return { value: roundDiv(a * ONE, b), exact: (a * ONE) % b === 0n };
}

export function format(v: bigint, pad = false) {
  const a = abs(v);
  let frac = String(a % ONE).padStart(10, "0");
  if (!pad) frac = frac.replace(/0+$/, "");
  return `${v < 0n ? "-" : ""}${a / ONE}${frac ? "." + frac : ""}`;
}

export function parse(s: string): bigint | null {
  const m = /^(-?)(\d+)(?:\.(\d{1,10}))?$/.exec(s.replace(/,/g, ""));
  if (!m) return null;
  const v = BigInt(m[2]) * ONE + BigInt((m[3] ?? "").padEnd(10, "0"));
  return m[1] ? -v : v;
}
