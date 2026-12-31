// The automatic styling of what you type (bold units, grouped thousands) and
// Ctrl+U, which undoes it for the nearest styled thing before the caret.
import { MARKED, PLAIN_MARK } from "./mark";
import { unitSpans } from "./unitText";
import { canonical, localize } from "./locale";

/** Once a number is followed by a space or a mark, it is grouped as it will be shown. */
export function autoFormat(next: string, previous: string, caret: number): { text: string; caret: number } {
  const same = { text: next, caret };
  if (next.length !== previous.length + 1 || caret < 2 || !/[\s?!;:)）。？！，、]/.test(next[caret - 1])) return same;
  const head = next.slice(0, caret - 1);
  const run = /(?<![\d.,'\u2019\u2060\u2063A-Za-z])\d{4,}(\.\d+)?$/.exec(head);
  if (!run) return same;
  const shown = localize(canonical(run[0]), true);
  if (shown === run[0]) return same;
  return { text: head.slice(0, run.index) + shown + next.slice(caret - 1), caret: caret + shown.length - run[0].length };
}

/** The text with the last styling before the caret taken off; null if there is none. */
export function unstyle(text: string, caret: number): { text: string; caret: number } | null {
  type Item = { start: number; end: number; plain: string };
  const items: Item[] = unitSpans(text).map(([start, end]) => ({ start, end, plain: text.slice(start, end) }));
  // numbers shown grouped, or about to be
  let at = 0;
  text.split(MARKED).forEach((part, i) => {
    if (!(i % 2))
      for (const m of part.matchAll(/\d+(?:[.,'\u2019\u00a0]\d+)*/g)) {
        const raw = canonical(m[0]).replace(/,(?=\d{2,3})/g, "");
        const grouped = localize(raw);
        if (grouped !== raw) items.push({ start: at + m.index, end: at + m.index + m[0].length, plain: raw });
      }
    at += part.length;
  });
  const before = items.filter((x) => x.start < caret).sort((a, b) => b.end - a.end)[0] ?? items.sort((a, b) => b.end - a.end)[0];
  if (!before) return null;
  const out = text.slice(0, before.start) + PLAIN_MARK + before.plain + text.slice(before.end);
  const grew = out.length - text.length;
  return { text: out, caret: caret >= before.end ? caret + grew : Math.min(caret, out.length) };
}

export const isUnstyleKey = (e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }) => (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "u";
