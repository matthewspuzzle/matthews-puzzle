// Keeps a panel inside the space it has. Nothing happens while the content fits;
// when it would overflow, the panel is zoomed out just far enough (and re-wraps).
import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  /** Smallest zoom. Below it, an inner `.scroll` parent takes over. */
  min?: number;
  /** Height on offer. Defaults to the box's own height. */
  room?: (box: HTMLElement) => number;
};

export default function Fit({ children, className, min = 0.3, room }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const roomRef = useRef(room);
  roomRef.current = room;

  const fit = useCallback(() => {
    const b = box.current;
    const el = inner.current;
    if (!b || !el) return;
    const style = el.style as CSSStyleDeclaration & { zoom: string };
    const before = style.zoom;
    style.zoom = "1";
    const space = roomRef.current ? roomRef.current(b) : b.clientHeight;
    if (space <= 0) {
      style.zoom = before;
      return;
    }
    const fits = () => el.getBoundingClientRect().height <= space + 0.5 && el.scrollWidth <= el.clientWidth + 1;
    if (fits()) return;
    let lo = min;
    let hi = 1;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      style.zoom = String(mid);
      if (fits()) lo = mid;
      else hi = mid;
    }
    style.zoom = String(lo);
  }, [min]);

  // before paint, so a change in content never shows an overflowing frame
  useLayoutEffect(fit);
  useEffect(() => {
    const b = box.current!;
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    ro.observe(inner.current!);
    if (b.parentElement) ro.observe(b.parentElement);
    // children that re-render on their own (splash line, typed text, search results)
    const mo = new MutationObserver(fit);
    mo.observe(inner.current!, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", fit);
    void document.fonts?.ready.then(fit);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [fit]);

  return (
    <div className={className ? `fit ${className}` : "fit"} ref={box}>
      <div className="fit-in" ref={inner}>{children}</div>
    </div>
  );
}
