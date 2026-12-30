// A block caret, 8 to 10 CSS px wide in whole game pixels, for every text box.
// It is drawn over the focused field with difference blending, so the letter
// under it stays readable on either colour. The native caret is hidden in CSS.
import { useEffect, useRef } from "react";
import { unit } from "./drag";
import { unitSpans } from "../game/unitText";
import { unitNodes } from "./Units";

type Field = HTMLInputElement | HTMLTextAreaElement;
const TEXT_TYPES = ["text", "search", "email", "url", "tel", "password", ""];
const isField = (el: Element | null): el is Field =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && TEXT_TYPES.includes(el.getAttribute("type") ?? ""));
const COPY = ["boxSizing", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "borderStyle", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "wordSpacing", "textAlign", "textTransform", "textIndent", "textRendering", "wordBreak", "overflowWrap"] as const;

export default function Caret() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const caret = ref.current!;
    const mirror = document.createElement("div");
    mirror.className = "caret-mirror";
    mirror.setAttribute("aria-hidden", "true");
    document.body.append(mirror);
    let raf = 0;
    let last = "";
    let spot = { x: 0, y: 0, lh: 0 };

    const hide = () => { caret.style.display = "none"; };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = document.activeElement;
      if (!isField(el) || el.disabled || el.readOnly || el.closest("[inert]")) return hide();
      const start = el.selectionStart;
      const end = el.selectionEnd;
      if (start === null || end === null || (start !== end && !el.dataset.composing)) return hide();
      const rect = el.getBoundingClientRect();
      if (!rect.width || !el.offsetWidth) return hide();
      // panels may be zoomed; the mirror is measured unzoomed and scaled back
      const k = rect.width / el.offsetWidth;
      const multi = el instanceof HTMLTextAreaElement;
      const value = el instanceof HTMLInputElement && el.type === "password" ? "•".repeat(el.value.length) : el.value;
      const key = `${value}\n${end}|${el.offsetWidth}|${el.offsetHeight}|${unit}|${el.scrollLeft}|${el.scrollTop}|${document.fonts.status}`;
      if (key !== last) {
        last = key;
        const style = getComputedStyle(el);
        for (const p of COPY) mirror.style[p] = style[p];
        mirror.style.width = `${el.offsetWidth}px`;
        mirror.style.whiteSpace = multi ? "pre-wrap" : "pre";
        if (!multi) mirror.style.textAlign = "left";
        const after = document.createElement("span");
        const spans = el.dataset.units ? unitSpans(value) : [];
        after.replaceChildren(...(end < value.length ? unitNodes(value, spans, end) : ["\u200b"]));
        mirror.replaceChildren(...unitNodes(value, spans, 0, end), after);
        const at = after.getClientRects()[0];
        const box = mirror.getBoundingClientRect();
        const lh = parseFloat(style.lineHeight) || at.height;
        spot = {
          x: at.left - box.left - el.scrollLeft,
          // inputs centre their one line; textareas start at the top
          y: multi ? at.top - box.top - (lh - at.height) / 2 - el.scrollTop : (el.offsetHeight - lh) / 2,
          lh,
        };
        // restart the blink, so the caret is solid while typing
        caret.style.animation = "none";
        void caret.offsetWidth;
        caret.style.animation = "";
      }
      const width = Math.max(2, Math.floor(9 / unit)) * unit;
      const height = 12 * unit * k;
      // stay inside the field and inside whatever scrolls or clips around it
      let left = rect.left;
      let right = rect.right;
      let top = rect.top;
      let bottom = rect.bottom;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflow === "visible") continue;
        const r = p.getBoundingClientRect();
        left = Math.max(left, r.left);
        right = Math.min(right, r.right);
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
      }
      const dpr = window.devicePixelRatio || 1;
      const snap = (v: number) => Math.round(v * dpr) / dpr;
      const x = Math.min(rect.left + spot.x * k, rect.right - width);
      const y = rect.top + (spot.y + spot.lh / 2) * k - height / 2;
      if (x < left - 1 || x + width > right + 1 || y < top - 2 || y + height > bottom + 2) return hide();
      caret.style.display = "block";
      caret.style.width = `${width}px`;
      caret.style.height = `${height}px`;
      caret.style.transform = `translate(${snap(x)}px, ${snap(y)}px)`;
    };
    // Chinese input methods keep a selection over what is still being composed
    const compose = (e: Event) => { if (isField(e.target as Element)) (e.target as Field).dataset.composing = "1"; };
    const composed = (e: Event) => { if (isField(e.target as Element)) delete (e.target as Field).dataset.composing; };
    document.addEventListener("compositionstart", compose);
    document.addEventListener("compositionend", composed);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      mirror.remove();
      document.removeEventListener("compositionstart", compose);
      document.removeEventListener("compositionend", composed);
    };
  }, []);

  return <div ref={ref} className="block-caret" aria-hidden />;
}
