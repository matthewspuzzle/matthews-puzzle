// Talking to people. A conversation is a pair of cards: what was said before,
// and what is being said now, laid over it. You may type, or hand over paper.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "../game/i18n";
import type { Look } from "../game/cosmetics";
import type { Talk } from "../game/people";
import type { Sheet } from "../game/shop";
import { unitSpans } from "../game/unitText";
import { localize } from "../game/locale";
import { autoFormat, isUnstyleKey, unstyle } from "../game/unstyle";
import { sfx } from "../game/audio";
import { DEFAULT_LOOK } from "../game/cosmetics";
import { person, type Body } from "../pixel/folk";
import { Bitmap } from "./Drawer";
import DeskArt from "./DeskArt";
import type { StaffId } from "../game/people";
import { Btn, Window, Words, cx, type PickFn } from "./kit";
import { U, bolded } from "./Units";

const TYPED_MAX = 120;

/** Head and shoulders across the desk. */
export function Portrait({ body, look = DEFAULT_LOOK, label }: { body: Body; look?: Look; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const paint = () => {
      g.fillStyle = "#6b4428";
      g.fillRect(0, 0, 24, 24);
      g.fillStyle = "#c9b795";
      g.fillRect(1, 1, 22, 17);
      person(g, 4, 6, body, { dir: "down", bob: Math.floor(performance.now() / 700) % 2 }, look);
      g.fillStyle = "#4a2f1d";
      g.fillRect(0, 22, 24, 2);
    };
    paint();
    const t = window.setInterval(paint, 350);
    return () => window.clearInterval(t);
  }, [body, look]);
  return <canvas ref={ref} width={24} height={24} className="pixelated portrait" role="img" aria-label={label} />;
}

type ComposerProps = { lang: Lang; marked: string; disabled?: boolean; onSend: (text: string) => void; onClose: () => void };

/** The chat box. Unit symbols show in bold as they are typed. */
function Composer({ lang, marked, disabled, onSend, onClose }: ComposerProps) {
  const tr = (en: string, zh: string) => (lang === "zh" ? zh : en);
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const shown = useRef<HTMLDivElement>(null);
  const spans = unitSpans(text);
  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${Math.max(el.scrollHeight, shown.current?.scrollHeight ?? 0)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement!);
    return () => ro.disconnect();
  }, [text]);
  const send = () => {
    if (!text.trim() || disabled) return;
    onSend(text.trim());
    setText("");
  };
  // where the caret belongs after the text has been restyled
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null) return;
    box.current!.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });
  const type = (value: string, at: number) => {
    const next = autoFormat(value.replace(/\n/g, " "), text, at);
    if (next.text !== value) caret.current = next.caret;
    setText(next.text);
  };
  const undoStyle = () => {
    const next = unstyle(text, box.current!.selectionStart);
    if (!next) return;
    caret.current = next.caret;
    setText(next.text);
  };
  return (
    <div className="composer">
      <div className="chat-box">
        <div className="type-field">
          <textarea ref={box} rows={1} value={text} maxLength={TYPED_MAX} spellCheck={false} autoComplete="off" enterKeyHint="send"
            aria-label={tr("Say something", "說點什麼")} placeholder={tr("type to talk...", "打字說話……")} data-units={spans.length > 0 || undefined}
            onChange={(e) => { sfx.key(); type(e.target.value, e.target.selectionStart); }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (isUnstyleKey(e)) { e.preventDefault(); undoStyle(); }
              if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
            }} />
          {spans.length > 0 && <div ref={shown} className="type-shown" aria-hidden>{bolded(text, spans)}</div>}
        </div>
      </div>
      <div className="row center">
        <Btn silent disabled={disabled || !text.trim()} onClick={send}>{tr("SEND", "傳送")}</Btn>
        <Btn silent disabled={disabled || !marked} onClick={() => setText((v) => `${v}${v && !v.endsWith(" ") ? " " : ""}${marked}`.slice(0, TYPED_MAX))}>{tr("ADD MARKED", "加入標記")}</Btn>
      </div>
    </div>
  );
}

type Props = {
  lang: Lang;
  title: string;
  name: string;
  role: ReactNode;
  body: Body | null;
  look?: Look;
  talk: Talk | null;
  picked: string[];
  marked: string;
  sheets: Sheet[];
  /** Pinned under the portrait: the question being asked. */
  ticket?: ReactNode;
  /** No more to be said: the box is put away. */
  closed?: boolean;
  onPick: PickFn;
  onSend: (text: string) => void;
  onSheet: (sheet: Sheet) => void;
  /** Takes a sheet they have written into your backpack. */
  onKeep: (text: string) => void;
  onClose: () => void;
  actions?: ReactNode;
  children?: ReactNode;
  /** They are thinking: nothing more can be sent yet. */
  busy?: boolean;
  /** A talk among several: shown in full instead of the two cards. */
  lines?: NonNullable<Talk["cur"]>[];
  /** Everyone round the table, each at a desk of their own. */
  seats?: { id: StaffId; name: string; speaking: boolean; note: string }[];
  /** The lender whose own desk this is. */
  desk?: StaffId;
  /** Which of them is thinking. */
  thinker?: string;
};

export default function TalkWindow(p: Props) {
  const i = p.lang === "zh" ? 1 : 0;
  const tr = (en: string, zh: string) => (i ? zh : en);
  const deck = useRef<HTMLDivElement>(null);
  const cur = p.talk?.cur;
  const mine = cur?.n ?? p.lines?.[p.lines.length - 1]?.n;
  useEffect(() => {
    // a new card is always brought into view
    const table = deck.current?.closest(".talk")?.querySelector(".table.speaking");
    (table ?? deck.current?.querySelector(".card.now"))?.scrollIntoView({ block: "nearest" });
  }, [mine, p.busy, p.thinker]);
  // round the table: what was asked last stays with the log, the answers go to their tables
  const asked = p.lines?.map((l) => l.who).lastIndexOf("you") ?? -1;
  const round = p.seats ? p.lines?.slice(asked + 1) ?? [] : [];
  const shown = p.seats ? p.lines?.slice(0, asked + 1) ?? [] : p.lines ?? [p.talk?.prev, cur];
  const card = (line: NonNullable<Talk["cur"]>, now: boolean, by?: string) => (
    <article key={line.n} className={cx("card", "line", now ? "now" : "before", line.who, by && `by-${by}`, line.paper && "paper")}>
      <p className="line-who">{line.who === "you" ? tr("YOU", "你") : line.name?.[i] ?? p.name}{line.paper ? ` · ${tr("on paper", "紙條")}` : ""}</p>
      <Words prose keepYears text={localize(line.text[i])} id={`line${line.n}-${i}`} picked={p.picked} onPick={p.onPick} />
      {line.paper && line.who === "them" && (
        <div className="row center"><Btn silent onClick={() => p.onKeep(line.text[i])}>{tr("KEEP SHEET", "收下紙張")}</Btn></div>
      )}
    </article>
  );
  return (
    <Window title={p.title} onClose={p.onClose} wide station className={cx("talk-window", p.seats && "team-window", p.desk && "desk-window")}>
      <div className="talk scroll">
        {p.seats ? (
          <ul className="tables">
            {p.seats.map((s) => {
              const said = round.find((l) => l.name?.[i] === s.name);
              return (
                <li key={s.id} className={cx("table", `by-${s.id}`, s.speaking && "speaking")}>
                  <div className="table-say scroll" role="log" aria-live="polite" aria-label={s.name}>
                    {said ? card(said, true, s.id) : s.speaking ? (
                      <p className="thinking" role="status">{tr("is thinking", "正在想")}<i>.</i><i>.</i><i>.</i></p>
                    ) : (
                      <p className="table-quiet">{p.busy ? tr("listening", "聽著") : tr("at the table", "在桌邊")}</p>
                    )}
                  </div>
                  <div className="table-seat">
                    <DeskArt id={s.id} label={s.name} talking={s.speaking} />
                    <p className="seat-name">{s.name}</p>
                    <p className="seat-note">{s.note}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
        <div className="talk-who">
          {p.body && <Portrait body={p.body} look={p.look} label={p.name} />}
          <div className="nameplate center-text">
            <p>{p.name}</p>
            <p className="role">{p.role}</p>
          </div>
          {p.desk && <DeskArt id={p.desk} label={p.name} talking={p.busy} />}
          {p.ticket}
        </div>
        )}
        <div className="talk-main">
          <div className="deck" ref={deck} role="log" aria-live="polite">
            {p.seats && !p.lines?.length && <p className="center-text dim">{tr("Say something. All three will answer.", "說句話吧，三位都會回應。")}</p>}
            {shown.map((line, k) => line && card(line, k === (p.seats ? shown.length : p.lines?.length ?? 2) - 1))}
            {!p.seats && p.busy && <p className="thinking" role="status">{p.thinker ?? p.name} {tr("is thinking", "正在想")}<i>.</i><i>.</i><i>.</i></p>}
          </div>
          {p.closed && p.children}
          {!p.closed && (
            <>
              <Composer lang={p.lang} disabled={p.busy} marked={p.marked} onSend={p.onSend} onClose={p.onClose} />
              {p.sheets.length > 0 && (
                <div className="hand-over">
                  {p.sheets.map((s) => (
                    <div className="card row sheet paper" key={s.id}>
                      <span className="wrap">{s.pixels ? <Bitmap pixels={s.pixels} className="thumb" /> : <U text={`“${s.text}”`} />}</span>
                      <Btn silent disabled={p.busy} onClick={() => p.onSheet(s)}>{tr("HAND PAPER", "遞紙條")}</Btn>
                    </div>
                  ))}
                </div>
              )}
              {p.actions}
              {p.children}
            </>
          )}
        </div>
      </div>
    </Window>
  );
}
