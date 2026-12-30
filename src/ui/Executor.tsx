import { useRef, useState } from "react";
import data from "../game/original.json";
import { spriteName, translate, type Lang } from "../game/i18n";
import type { Dir } from "../game/render";
import { U } from "./Units";
import Fit from "./Fit";
import { Art, Btn, Icon, cx } from "./kit";
import { justDragged, startDrag, unit, type Point } from "./drag";

export const SPRITES = ["Mover", "Feeler", "Looker", "Interactor", "Rememberer", "Retriever", "Forgetter", "Adder", "Subtractor", "Multiplier", "Divider", "Answerer", "Knocker", "Kicker"];
const icons = data.icons as Record<string, string[]>;

export type Step = { id: number; name: string; dir: Dir; out: ((lang: Lang) => string) | null };

type Props = {
  lang: Lang;
  script: Step[];
  current: number | null;
  running: boolean;
  busy: string | null;
  on: Record<string, boolean>;
  say: (s: Step) => string | null;
  onUse: (name: string) => void;
  onAdd: (name: string, at?: number) => void;
  onMove: (id: number, at: number) => void;
  onRemove: (id: number) => void;
  onTurn: (id: number) => void;
  onUseBlock: (id: number) => void;
  onRun: () => void;
  onStop: () => void;
  onClear: () => void;
  onHalt: (name: string) => void;
};

function ghostBlock(name: string, label: string, width: number) {
  const icon = document.querySelector(`[data-icon="${name}"]`)?.innerHTML ?? "";
  const el = document.createElement("div");
  el.className = "brick";
  el.innerHTML = `<span class="brick-main">${icon}<span></span></span>`;
  el.querySelector(".brick-main > span")!.textContent = label;
  el.style.width = `${width}px`;
  return el;
}

export default function Executor(p: Props) {
  const t = (k: string) => translate(p.lang, k);
  const [gap, setGap] = useState<number | null>(null);
  const [lifted, setLifted] = useState<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const [flash, setFlash] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const index = useRef<number | null>(null);

  // Which slot would the dragged block click into?
  const find = (pt: Point, skip: number | null): { at: number; pos: Point } | null => {
    const z = zone.current?.getBoundingClientRect();
    if (!z || pt.x < z.left - 20 * unit || pt.x > z.right + 20 * unit || pt.y < z.top || pt.y > z.bottom) return null;
    const view = list.current!;
    const v = view.getBoundingClientRect();
    if (pt.y < v.top + 16 * unit) view.scrollTop -= 3 * unit;
    else if (pt.y > v.bottom - 16 * unit) view.scrollTop += 3 * unit;
    const blocks = [...view.querySelectorAll<HTMLElement>("[data-step]")].filter((b) => Number(b.dataset.step) !== skip);
    const at = blocks.filter((b) => {
      const r = b.getBoundingClientRect();
      return r.top + r.height / 2 < pt.y;
    }).length;
    const a = anchor.current!.getBoundingClientRect();
    const y = at === 0 ? a.top : blocks[at - 1].getBoundingClientRect().bottom;
    return { at, pos: { x: a.left, y } };
  };

  const drag = (e: React.PointerEvent, name: string, step: Step | null) =>
    startDrag(e, {
      ghost: () => ghostBlock(name, spriteName(p.lang, name), anchor.current!.getBoundingClientRect().width),
      start: () => step && setLifted(step.id),
      move: (pt) => {
        const hit = find(pt, step?.id ?? null);
        index.current = hit?.at ?? null;
        setGap(hit?.at ?? null);
        return hit?.pos ?? null;
      },
      drop: (_target, pt) => {
        const hit = find(pt, step?.id ?? null);
        if (hit) {
          if (step) {
            const from = p.script.findIndex((s) => s.id === step.id);
            p.onMove(step.id, hit.at >= from ? hit.at + 1 : hit.at);
          } else p.onAdd(name, hit.at);
          setFresh(hit.at);
          setFlash((f) => f + 1);
        } else if (step) p.onRemove(step.id);
      },
      end: () => {
        setGap(null);
        setLifted(null);
      },
    });

  const shown = p.script.filter((s) => s.id !== lifted);
  const mark = <div key="gap" className="drop-gap" aria-hidden />;

  return (
    <section className="executor" aria-label={t("executor")}>
      <h2 className="title-bar">{t("executor")}</h2>
      <div className="exec-body">
        <div className="palette">
          <h3 className="col-head">{t("sprites")}</h3>
          <div className="scroll grow">
            <Fit room={(box) => box.parentElement!.clientHeight}>
            <div className="pal-list">
              {SPRITES.map((name) => (
                <div className="pal-row" key={name}>
                  <button
                    type="button"
                    className={cx("brick pal", p.busy === name && "active", (name === "Mover" || name === "Feeler") && !p.on[name] && "off")}
                    onPointerDown={(e) => drag(e, name, null)}
                    onClick={() => !justDragged() && p.onUse(name)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); p.onAdd(name); }
                    }}
                  >
                    <span className="brick-main">
                      <span data-icon={name} className="brick-icon"><Art rows={icons[name]} /></span>
                      <span>{spriteName(p.lang, name)}</span>
                    </span>
                  </button>
                  <Btn silent mini aria-label={`${t("add")} ${spriteName(p.lang, name)}`} onClick={() => { setFresh(p.script.length); p.onAdd(name); }}>
                    <Icon name="plus" />
                  </Btn>
                </div>
              ))}
            </div>
            </Fit>
          </div>
        </div>
        <div className="script" data-drop="script" ref={zone}>
          <div className="script-tools">
            <Btn silent disabled={!p.running && !p.script.length} onClick={p.running ? p.onStop : p.onRun}>
              <Icon name={p.running ? "stop" : "play"} />
              <span>{t(p.running ? "stop" : "run")}</span>
            </Btn>
            <Btn silent disabled={!p.script.length} onClick={p.onClear}>{t("clear")}</Btn>
          </div>
          <div className="scroll grow" ref={list}>
            <div className="steps">
              {["Mover", "Feeler"].filter((n) => p.on[n]).map((n) => (
                <div className="brick step daemon" key={n}>
                  <span className="brick-main">
                    <span className="brick-icon"><Art rows={icons[n]} /></span>
                    <span className="brick-text">{spriteName(p.lang, n)}</span>
                  </span>
                  <Btn silent mini aria-label={`${t("remove")} ${spriteName(p.lang, n)}`} onClick={() => p.onHalt(n)}>
                    <Icon name="close" />
                  </Btn>
                </div>
              ))}
              <div ref={anchor} className="anchor" />
              {shown.map((s, i) => (
                <div key={s.id} className="step-wrap">
                  {gap === i && mark}
                  <div
                    data-step={s.id}
                    key={fresh === i ? `f${flash}` : "s"}
                    className={cx("brick step", p.current === s.id && "now", fresh === i && flash > 0 && "clicked")}
                  >
                    <button type="button" className="brick-main" onPointerDown={(e) => drag(e, s.name, s)} onClick={() => !justDragged() && p.onUseBlock(s.id)}>
                      <span className="brick-icon"><Art rows={icons[s.name]} /></span>
                      <span className="brick-text">
                        <span>{spriteName(p.lang, s.name)}</span>
                        {p.say(s) && <small><U text={p.say(s)!} /></small>}
                      </span>
                    </button>
                    {s.name === "Mover" && (
                      <Btn mini aria-label={t("turnDir")} onClick={() => p.onTurn(s.id)}><Icon name={s.dir} /></Btn>
                    )}
                    <Btn silent mini aria-label={t("remove")} onClick={() => p.onRemove(s.id)}><Icon name="close" /></Btn>
                  </div>
                </div>
              ))}
              {gap !== null && gap >= shown.length && mark}
              {gap === null && <div className="step-slot">{!p.script.length && t("dragHere")}</div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
