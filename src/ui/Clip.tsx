// One line of a stored entry, cut to the room it has: "What w...".
import { useLayoutEffect, useRef } from "react";
import { unitSpans } from "../game/unitText";
import { unitNodes } from "./Units";

export default function Clip({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const spans = unitSpans(text);
    // the first `n` UTF-16 units, bold where the whole entry has a unit
    const put = (n: number, tail = "") => el.replaceChildren(...unitNodes(text, spans, 0, n), tail);
    const fit = () => {
      put(text.length);
      if (el.scrollWidth <= el.clientWidth) return;
      const chars = Array.from(text);
      let lo = 0;
      let hi = chars.length - 1;
      const cut = (n: number) => put(chars.slice(0, n).join("").trimEnd().length, "...");
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        cut(mid);
        if (el.scrollWidth <= el.clientWidth) lo = mid;
        else hi = mid - 1;
      }
      cut(lo);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    void document.fonts.ready.then(fit);
    return () => ro.disconnect();
  }, [text]);
  return <span className="clip" ref={ref} />;
}
