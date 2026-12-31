import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { translate, type Lang } from "../game/i18n";
import { sfx } from "../game/audio";
import { Btn, Words, Window, cx, type PickFn } from "./kit";
import { unitSpans } from "../game/unitText";
import { Sym, bolded } from "./Units";
import TypeBasket from "./scenes/TypeBasket";
import { autoFormat, isUnstyleKey, unstyle } from "../game/unstyle";

export const PAPER_MAX = 80;
const KEYS = ["1234567890", "QWERTYUIOP", "ASDFGHJKL?", "ZXCVBNM,.'", "+-×÷=°$%()"];

type Props = {
  lang: Lang;
  text: string;
  picked: string[];
  /** Looked at, not touched. */
  readOnly?: boolean;
  onText: (s: string) => void;
  onPick: PickFn;
  onTake: () => void;
  onClose: () => void;
  children: ReactNode;
};

export default function Typewriter(p: Props) {
  const t = (k: string) => translate(p.lang, k);
  const input = useRef<HTMLTextAreaElement>(null);
  const [down, setDown] = useState("");
  const timer = useRef(0);
  const caps = useRef(false);
  const shown = useRef<HTMLDivElement>(null);
  const spans = unitSpans(p.text);

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
    return () => window.clearTimeout(timer.current);
  }, []);

  // the sheet grows with what is on it
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      // bold is a little wider, and may need a line more
      el.style.height = `${Math.max(el.scrollHeight, shown.current?.scrollHeight ?? 0)}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [p.text]);

  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null) return;
    input.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });
  const undoStyle = () => {
    const next = unstyle(p.text, input.current?.selectionStart ?? p.text.length);
    if (!next) return sfx.deny();
    caret.current = next.caret;
    sfx.tab();
    p.onText(next.text.slice(0, PAPER_MAX));
  };
  // Ctrl+U also works when the keys on screen are being used
  const undoRef = useRef(undoStyle);
  undoRef.current = undoStyle;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isUnstyleKey(e) && !p.readOnly && !e.defaultPrevented) { e.preventDefault(); undoRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [p.readOnly]);

  const change = (next: string, at = next.length) => {
    const typed = autoFormat(next.replace(/\n/g, " "), p.text, at);
    if (typed.text !== next) caret.current = typed.caret;
    next = typed.text.slice(0, PAPER_MAX);
    if (next === p.text) return;
    const added = next.length > p.text.length ? next[next.length - 1] : "";
    if (!added) sfx.space();
    else {
      if (added === " ") sfx.space();
      else sfx.key();
      if (next.length === PAPER_MAX - 6) sfx.bell();
      flash(added.toUpperCase());
    }
    p.onText(next);
  };
  const flash = (k: string) => {
    setDown(k);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDown(""), 110);
  };
  const press = (k: string) => {
    if (p.text.length >= PAPER_MAX) return sfx.deny();
    change(p.text + (caps.current ? k : k.toLowerCase()));
  };

  const keyboard = (
    <>
      <div className="platen" style={{ "--at": p.text.length / PAPER_MAX } as React.CSSProperties}>
        <i className="knob" />
        <div className="roller" />
        <i className="knob" />
        <i className="carriage-mark" />
      </div>
      <div className="machine">
      <TypeBasket struck={down === "CAPS" ? "" : down} />
      <div className="keyboard" inert={p.readOnly}>
        {KEYS.map((row) => (
          <div className="key-row" key={row}>
            {[...row].map((k) => (
              <button type="button" tabIndex={-1} key={k} className={cx("key", down === k && "down")} onClick={() => press(k)}>{k === "°" || k === "%" ? <Sym>{k}</Sym> : k}</button>
            ))}
          </div>
        ))}
        <div className="key-row">
          <button type="button" className="key wide-key" onClick={() => { if (p.text) change(p.text.slice(0, -1)); }}>←</button>
          <button type="button" className="key space-key" aria-label={t("space")} onClick={() => press(" ")} />
          <button type="button" className="key wide-key" onClick={() => { caps.current = !caps.current; setDown(caps.current ? "CAPS" : ""); sfx.tab(); }}>Aa</button>
        </div>
      </div>
      </div>
    </>
  );

  return (
    <Window title={t("typewriter")} onClose={p.onClose} wide className="type-window" station>
      <div className="scroll grow">
        <div className="type-desk">
          <div className="station typewriter">
            <div className="typed-sheet">
              {p.readOnly ? (
                <Words typed text={p.text} id="typing" picked={p.picked} onPick={p.onPick} />
              ) : (
                <>
                  <div className="type-field">
                    <textarea
                      ref={input}
                      value={p.text}
                      rows={2}
                      maxLength={PAPER_MAX}
                      placeholder={t("typePlaceholder")}
                      aria-label={t("typewriter")}
                      data-units={spans.length > 0 || undefined}
                      spellCheck={false}
                      autoComplete="off"
                      onChange={(e) => change(e.target.value, e.target.selectionStart)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); sfx.carriage(); }
                        if (e.key === "Escape") p.onClose();
                        if (isUnstyleKey(e)) { e.preventDefault(); undoStyle(); }
                      }}
                    />
                    {spans.length > 0 && <div ref={shown} className="type-shown" aria-hidden>{bolded(p.text, spans)}</div>}
                  </div>
                  <span className="count">{p.text.length}/{PAPER_MAX}</span>
                </>
              )}
            </div>
            {keyboard}
            {!p.readOnly && (
              <div className="row center">
                <Btn silent disabled={!p.text.trim()} onClick={p.onTake}>{t("takePaper")}</Btn>
                <Btn silent disabled={!p.text} onClick={() => { sfx.carriage(); p.onText(""); }}>{t("wipe")}</Btn>
              </div>
            )}
          </div>
          <div className="station">
            {!p.readOnly && p.text.trim() && (
              <div className="paper small">
                <Words typed text={p.text} id="typing" picked={p.picked} onPick={p.onPick} />
              </div>
            )}
            {p.children}
          </div>
        </div>
      </div>
    </Window>
  );
}
