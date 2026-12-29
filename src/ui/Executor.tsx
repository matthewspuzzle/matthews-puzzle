import { useState, type PointerEvent as RPointerEvent } from "react";
import { sfx } from "../game/audio";
import { NAMES, translate, type Key, type Lang, type Msg } from "../game/i18n";
import { SPRITE_ART } from "../game/icons";
import { MODULE_NAMES, type ModuleName } from "../game/modules";
import type { Dir } from "../game/world";
import { Art, Btn, Icon, Scroll, cx, startDrag, wasDragged } from "./pixel";
import { unit } from "./scale";

export interface Block {
  id: number;
  name: ModuleName;
  /** only used by the Mover */
  dir: Dir;
  /** what this block last reported */
  out: Msg | null;
}

interface Props {
  lang: Lang;
  script: Block[];
  appended: number;
  current: number | null;
  running: boolean;
  busy: ModuleName | null;
  on: { Mover: boolean; Feeler: boolean };
  say: (block: Block) => string | null;
  onUse: (name: ModuleName) => void;
  onAdd: (name: ModuleName, index?: number) => void;
  onMove: (id: number, index: number) => void;
  onRemove: (id: number) => void;
  onTurn: (id: number) => void;
  onUseBlock: (id: number) => void;
  onRun: () => void;
  onStop: () => void;
  onClear: () => void;
  onHalt: (name: "Mover" | "Feeler") => void;
  onKeep: () => void;
  onHover: (over: boolean) => void;
}

/** Where in the script the pointer is, or null if it is somewhere else. */
function slotAt(x: number, y: number) {
  const zone = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop="script"]');
  if (!zone) return null;
  const view = zone.querySelector<HTMLElement>(".px-view");
  if (view) {
    const r = view.getBoundingClientRect();
    if (y < r.top + 16 * unit()) view.scrollTop -= 3 * unit();
    else if (y > r.bottom - 16 * unit()) view.scrollTop += 3 * unit();
  }
  return [...zone.querySelectorAll<HTMLElement>("[data-block]")].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2 < y;
  }).length;
}

export function Executor(p: Props) {
  const t = (k: Key) => translate(p.lang, k);
  const names = NAMES[p.lang];
  const [dropAt, setDropAt] = useState<number | null>(null);
  const hovering = (at: { x: number; y: number } | null) => setDropAt(at ? slotAt(at.x, at.y) : null);

  const fromPalette = (e: RPointerEvent, name: ModuleName) =>
    startDrag(
      e,
      names[name],
      (to, x, y) => {
        if (to === "script") p.onAdd(name, slotAt(x, y) ?? undefined);
        else if (to !== "palette") p.onKeep(); // Knowledge Sprites cannot be dropped
      },
      hovering,
    );

  const fromScript = (e: RPointerEvent, b: Block) =>
    startDrag(
      e,
      names[b.name],
      (to, x, y) => {
        if (to === "script") p.onMove(b.id, slotAt(x, y) ?? p.script.length);
        else if (to === "palette") p.onRemove(b.id);
      },
      hovering,
    );

  const marker = <li className="drop-mark" aria-hidden />;

  return (
    <section className="executor" aria-label={t("executor")}>
      <h2 className="bar">{t("executor")}</h2>
      <div className="exec-body">
        <div className="palette" data-drop="palette">
          <h3 className="col-head">{t("sprites")}</h3>
          <Scroll className="grow">
            <div className="pal-list">
              {MODULE_NAMES.map((n) => (
                <div className="pal-row" key={n} onPointerEnter={() => p.onHover(true)} onPointerLeave={() => p.onHover(false)}>
                  <button
                    type="button"
                    className={cx("block", p.busy === n && "active", (n === "Mover" || n === "Feeler") && !p.on[n] && "off")}
                    onPointerDown={(e) => fromPalette(e, n)}
                    onClick={() => { if (!wasDragged()) p.onUse(n); }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.shiftKey) {
                        e.preventDefault();
                        p.onAdd(n);
                      }
                    }}
                  >
                    <Art rows={SPRITE_ART[n]} />
                    <span>{names[n]}</span>
                  </button>
                  <Btn silent className="mini" aria-label={`${t("add")} ${names[n]}`} onClick={() => p.onAdd(n)}>
                    <Icon name="plus" />
                  </Btn>
                </div>
              ))}
            </div>
          </Scroll>
        </div>

        <div className="script" data-drop="script" aria-label={t("script")}>
          <div className="script-tools">
            <Btn silent disabled={!p.running && !p.script.length} aria-label={t(p.running ? "stop" : "run")} onClick={p.running ? p.onStop : p.onRun}>
              <Icon name={p.running ? "stop" : "play"} />
              <span>{t(p.running ? "stop" : "run")}</span>
            </Btn>
            <Btn silent disabled={!p.script.length} onClick={p.onClear}>{t("clear")}</Btn>
          </div>
          <div className="daemons">
            {(["Mover", "Feeler"] as const).filter((n) => p.on[n]).map((n) => (
              <span className="chip" key={n}>
                <Art rows={SPRITE_ART[n]} />
                <span>{names[n]}</span>
                <Btn silent className="mini" aria-label={`${t("stop")} ${names[n]}`} onClick={() => p.onHalt(n)}>
                  <Icon name="close" />
                </Btn>
              </span>
            ))}
          </div>
          <Scroll className="grow" stick={p.appended}>
            <ol className="steps">
              {p.script.map((b, i) => (
                <FragmentWithMark key={b.id} mark={dropAt === i ? marker : null}>
                  <li data-block className={cx("step", p.current === b.id && "now")}>
                    <button
                      type="button"
                      className="step-main"
                      onPointerDown={(e) => fromScript(e, b)}
                      onClick={() => { if (!wasDragged()) p.onUseBlock(b.id); }}
                      onKeyDown={(e) => {
                        if (e.key === "Delete" || e.key === "Backspace") p.onRemove(b.id);
                        else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
                          e.preventDefault();
                          p.onMove(b.id, e.key === "ArrowUp" ? i - 1 : i + 2);
                        }
                      }}
                    >
                      <span className="step-name">
                        <Art rows={SPRITE_ART[b.name]} />
                        <span>{names[b.name]}</span>
                      </span>
                      {p.say(b) && <span className="step-out">{p.say(b)}</span>}
                    </button>
                    {b.name === "Mover" && (
                      <Btn silent className="mini" aria-label={`${t("turnDir")} ${b.dir}`} onClick={() => { sfx.turn(); p.onTurn(b.id); }}>
                        <Icon name={b.dir} />
                      </Btn>
                    )}
                    <Btn silent className="mini" aria-label={`${t("remove")} ${names[b.name]}`} onClick={() => p.onRemove(b.id)}>
                      <Icon name="close" />
                    </Btn>
                  </li>
                </FragmentWithMark>
              ))}
              {dropAt === p.script.length && marker}
              <li className="step-slot" aria-hidden />
            </ol>
          </Scroll>
        </div>
      </div>
    </section>
  );
}

function FragmentWithMark({ mark, children }: { mark: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      {mark}
      {children}
    </>
  );
}
