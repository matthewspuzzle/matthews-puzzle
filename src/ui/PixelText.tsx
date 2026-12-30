// Headings larger than the body text, built from the same pixel as the font.
// Latin headings are set in Alagard; Chinese, which it lacks, stays in Fusion Pixel.
import { useLayoutEffect, useRef, useState } from "react";
import { enlarge, fromCanvas, rgb, toCanvas } from "../pixel/epx";
import { unit } from "./drag";

const FUSION = '12px "Fusion Pixel 12px Proportional TC"';
const ALAGARD = '16px "Alagard", "Fusion Pixel 12px Proportional TC"';
const LINE = 16;
/** Every heading is the same size: its font at twice the height, in one-unit pixels. */
const SIZE = 2;

/** Words in English, single characters in Chinese; closing marks stay with what precedes them. */
const tokens = (text: string) => text.match(/[\u2e80-\u9fff\uff00-\uffef][？！。，、：…]*|[^\s\u2e80-\u9fff\uff00-\uffef]+|\s+/g) ?? [];

type Props = { text: string; shadow?: boolean };

export default function PixelText({ text, shadow }: Props) {
  const font = /[\u2e80-\u9fff]/.test(text) ? FUSION : ALAGARD;
  const wrap = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [room, setRoom] = useState(0);
  const [ready, setReady] = useState(0);

  useLayoutEffect(() => {
    const el = wrap.current!;
    const box = el.closest<HTMLElement>(".front, .owl, .end") ?? document.documentElement;
    const measure = () => {
      // beside each other on short wide screens, the title columns are narrow
      const column = el.closest(".title-head") && window.matchMedia("(max-height: 560px) and (min-width: 560px)").matches;
      const frame = el.closest(".title-card") ? 60 : 24;
      setRoom(Math.max(40, Math.min(column ? 210 : 420, Math.floor(box.clientWidth / unit) - frame)));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    measure();
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  useLayoutEffect(() => {
    let live = true;
    void document.fonts.load(font, text).then(() => live && setReady((v) => v + 1));
    return () => { live = false; };
  }, [text, font]);

  useLayoutEffect(() => {
    const out = canvas.current!;
    if (!room) return;
    const probe = document.createElement("canvas").getContext("2d")!;
    probe.font = font;
    const width = (s: string) => Math.ceil(probe.measureText(s).width);
    // as large as asked, unless a single word would not fit
    let size: number = SIZE;
    while (size > 1 && tokens(text).some((w) => width(w) * size > room - 6)) size--;
    const lines: string[] = [];
    let line = "";
    for (const w of tokens(text)) {
      if (line.trim() && width((line + w).trimEnd()) * size > room - 6) { lines.push(line.trim()); line = ""; }
      line += w;
    }
    if (line.trim()) lines.push(line.trim());
    const base = document.createElement("canvas");
    base.width = Math.max(1, ...lines.map(width)) + 2;
    base.height = lines.length * LINE + 1;
    const g = base.getContext("2d", { willReadFrequently: true })!;
    g.font = font;
    g.fillStyle = "#fff";
    // whole-pixel origins, so no glyph is smeared across two columns
    lines.forEach((l, i) => g.fillText(l, Math.floor((base.width - width(l)) / 2), 12 + i * LINE));
    const grid = fromCanvas(base);
    // hard edges only: every pixel is on or off
    grid.d = grid.d.map((p) => (p >>> 24 > 110 ? rgb(0xe8bd6a) : 0));
    // trim the blank rows above and below the ink, so a heading takes no spare room
    const rows = Array.from({ length: grid.h }, (_, y) => grid.d.subarray(y * grid.w, (y + 1) * grid.w).some(Boolean));
    const top = Math.max(0, rows.indexOf(true));
    const bottom = Math.max(top + 1, rows.lastIndexOf(true) + 1);
    const big = enlarge({ w: grid.w, h: bottom - top, d: grid.d.slice(top * grid.w, bottom * grid.w) }, size);
    const art = toCanvas(big);
    const off = shadow ? 3 : 0;
    out.width = art.width + off;
    out.height = art.height + off;
    out.style.width = `calc(var(--u) * ${out.width})`;
    out.style.height = `calc(var(--u) * ${out.height})`;
    const o = out.getContext("2d")!;
    if (shadow) {
      o.drawImage(toCanvas({ ...big, d: big.d.map((p) => (p ? rgb(0x6b3a22) : 0)) }), off, off);
    }
    o.drawImage(art, 0, 0);
  }, [text, font, shadow, room, ready]);

  return (
    <span className="pixel-text" ref={wrap}>
      <span className="sr-only">{text}</span>
      <canvas ref={canvas} width={1} height={1} className="pixelated" aria-hidden />
    </span>
  );
}
