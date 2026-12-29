// The unfinished state of each level, kept between visits: position, memory,
// scripts, papers, drawings, books and pigeons.
import { M, type Msg } from "./msg";

const PREFIX = "mp-run-v1:";

const encode = (_: string, v: unknown) => {
  if (typeof v === "bigint") return { $n: String(v) };
  if (typeof v === "function") return (v as Msg).data ? { $m: (v as Msg).data } : null;
  return v;
};
const decode = (_: string, v: unknown) => {
  if (v && typeof v === "object") {
    const o = v as { $n?: string; $m?: Parameters<typeof M> | [string, (string | number | Msg)[]] };
    if (typeof o.$n === "string") return BigInt(o.$n);
    if (o.$m) return M(o.$m[0] as string, ...(o.$m[1] as (string | number | Msg)[]));
  }
  return v;
};

export function loadRun<T>(level: number): Partial<T> | null {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + level) ?? "null", decode);
  } catch {
    return null; // storage unavailable or damaged: start the level afresh
  }
}

export function saveRun(level: number, state: object) {
  try {
    localStorage.setItem(PREFIX + level, JSON.stringify(state, encode));
  } catch {
    /* storage unavailable or full */
  }
}

export function clearRun(level: number) {
  try {
    localStorage.removeItem(PREFIX + level);
  } catch {
    /* storage unavailable */
  }
}

export function hasRun(level: number) {
  try {
    return localStorage.getItem(PREFIX + level) !== null;
  } catch {
    return false;
  }
}
