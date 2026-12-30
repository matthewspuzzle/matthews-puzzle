// One line of a stored entry, cut to the room it has: "What w...".
import { useLayoutEffect, useRef } from "react";

export default function Clip({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      el.textContent = text;
      if (el.scrollWidth <= el.clientWidth) return;
      const chars = Array.from(text);
      let lo = 0;
      let hi = chars.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        el.textContent = `${chars.slice(0, mid).join("").trimEnd()}...`;
        if (el.scrollWidth <= el.clientWidth) lo = mid;
        else hi = mid - 1;
      }
      el.textContent = `${chars.slice(0, lo).join("").trimEnd()}...`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    void document.fonts.ready.then(fit);
    return () => ro.disconnect();
  }, [text]);
  return <span className="clip" ref={ref} />;
}
