// Unit symbols are written in bold, everywhere.
import type { ReactNode } from "react";
import { unitSpans, type Span } from "../game/unitText";

/** A symbol already known to be a unit. */
export const Sym = ({ children }: { children: ReactNode }) => <strong className="unit">{children}</strong>;

/** The stretch `from`–`to` of `text`, cut at the edges of its unit symbols. */
function pieces(text: string, spans: Span[], from = 0, to = text.length) {
  const out: { text: string; unit: boolean; at: number }[] = [];
  let at = from;
  for (const [a, b] of spans) {
    const start = Math.max(a, from);
    const end = Math.min(b, to);
    if (start >= end) continue;
    if (start > at) out.push({ text: text.slice(at, start), unit: false, at });
    out.push({ text: text.slice(start, end), unit: true, at: start });
    at = end;
  }
  if (at < to) out.push({ text: text.slice(at, to), unit: false, at });
  return out;
}

export const bolded = (text: string, spans: Span[], from?: number, to?: number): ReactNode =>
  pieces(text, spans, from, to).map((p) => (p.unit ? <Sym key={p.at}>{p.text}</Sym> : p.text));

/** Any running text. `quoting` lists entries the line may end by repeating, which keep their own bold. */
export function U({ text, quoting = [] }: { text: string; quoting?: string[] }) {
  let spans = unitSpans(text);
  const entry = quoting.find((q) => text.endsWith(q) && unitSpans(q).length > 0);
  if (entry) {
    const at = text.length - entry.length;
    spans = [...spans.filter(([, end]) => end <= at), ...unitSpans(entry).map(([a, b]): Span => [a + at, b + at])];
  }
  return <>{bolded(text, spans)}</>;
}

/** The same as DOM nodes, for the places that write their text by hand. */
export const unitNodes = (text: string, spans = unitSpans(text), from?: number, to?: number): Node[] =>
  pieces(text, spans, from, to).map((p) => {
    if (!p.unit) return document.createTextNode(p.text);
    const el = document.createElement("strong");
    el.className = "unit";
    el.textContent = p.text;
    return el;
  });
