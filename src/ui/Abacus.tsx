// The abacus carried in every backpack: 15 whole-number lines, a dividing bar,
// then 10 fraction lines, each with 10 beads. Beads pushed up (or left, when the
// lines lie flat on a tall screen) are the ones that count.
import type { ReactNode } from "react";
import { translate, type Lang } from "../game/i18n";
import { ONE, format } from "../game/num";
import { sfx } from "../game/audio";
import { Btn, Window, Words, cx, type PickFn } from "./kit";

export const WHOLE_LINES = 15;
export const FRACTION_LINES = 10;
const BEADS = 10;
/** Bead positions on a line: the ten beads and the room they slide through. */
const SPOTS = 13;

export const blankAbacus = () => Array<number>(WHOLE_LINES + FRACTION_LINES).fill(0);

export const ABACUS_ART = ["XXXXXXXXXXXX", "X..X..X..X.X", "X.XXXXXX.X.X", "X..X..X.XXXX", "X..X.XXX.X.X", "X.XXXX.X.X.X", "X..X..XXXX.X", "X.XXXX.X.X.X", "X..X..X..X.X", "X..X..X..X.X", "XXXXXXXXXXXX", "X..........X"];

/** The number set on the lines, as the mind's fixed-point value. A full line carries into the next. */
export const abacusValue = (beads: number[]) =>
  beads.reduce((sum, n, i) => {
    const place = WHOLE_LINES - 1 - i; // 14 … 0, then -1 … -10
    return sum + BigInt(n) * (place >= 0 ? ONE * 10n ** BigInt(place) : ONE / 10n ** BigInt(-place));
  }, 0n);

const grouped = (v: string) => {
  const [whole, frac] = v.split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (frac ? `.${frac}` : "");
};

type Props = {
  lang: Lang;
  beads: number[];
  picked: string[];
  onPick: PickFn;
  onChange: (beads: number[]) => void;
  onClose: () => void;
  children: ReactNode;
};

export default function Abacus(p: Props) {
  const t = (k: string, ...a: number[]) => translate(p.lang, k, ...a);
  const value = grouped(format(abacusValue(p.beads)));

  const set = (line: number, n: number) => {
    const next = Math.max(0, Math.min(BEADS, n));
    if (next === p.beads[line]) return;
    (next > p.beads[line] ? sfx.up : sfx.down)();
    p.onChange(p.beads.map((v, i) => (i === line ? next : v)));
  };
  // pressing a bead slides it, and every bead in its way, to the other end
  const press = (line: number, spot: number) => {
    const n = p.beads[line];
    const rest = SPOTS - (BEADS - n); // where the uncounted beads begin
    if (spot < n) set(line, spot);
    else if (spot >= rest) set(line, n + spot - rest + 1);
  };

  const lines = (from: number, count: number) =>
    p.beads.slice(from, from + count).map((n, k) => {
      const line = from + k;
      const label = line < WHOLE_LINES ? t("rodWhole", WHOLE_LINES - line) : t("rodFraction", line - WHOLE_LINES + 1);
      return (
        <div className="ab-line" key={line}>
          <span className="ab-digit">{n}</span>
          <div
            className="ab-rod"
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={BEADS}
            aria-valuenow={n}
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const flat = r.width > r.height;
              const at = flat ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
              press(line, Math.max(0, Math.min(SPOTS - 1, Math.floor(at * SPOTS))));
            }}
            onKeyDown={(e) => {
              const d = e.key === "ArrowUp" || e.key === "ArrowLeft" ? 1 : e.key === "ArrowDown" || e.key === "ArrowRight" ? -1 : 0;
              if (d) { e.preventDefault(); set(line, n + d); }
            }}
          >
            {Array.from({ length: BEADS }, (_, b) => (
              <i key={b} className={cx("bead", (b === 4 || b === 5) && "mid")} style={{ "--spot": b < n ? b : b + SPOTS - BEADS } as React.CSSProperties} />
            ))}
          </div>
        </div>
      );
    });

  return (
    <Window title={t("abacus")} onClose={p.onClose} wide className="abacus-window" station>
      <div className="scroll grow">
        <div className="station">
          <div className="ab-total">
            <Words text={value} id={`abacus${value}`} picked={p.picked} onPick={p.onPick} />
          </div>
          <div className="abacus">
            <section className="ab-part whole">
              <h3>{t("abWhole")}</h3>
              <div className="ab-lines">{lines(0, WHOLE_LINES)}</div>
            </section>
            <i className="ab-divider" role="separator" />
            <section className="ab-part frac">
              <h3>{t("fraction")}</h3>
              <div className="ab-lines">{lines(WHOLE_LINES, FRACTION_LINES)}</div>
            </section>
          </div>
          <div className="row center">
            <Btn silent disabled={!p.beads.some(Boolean)} onClick={() => { sfx.tear(); p.onChange(blankAbacus()); }}>{t("abacusClear")}</Btn>
          </div>
          {p.children}
        </div>
      </div>
    </Window>
  );
}
