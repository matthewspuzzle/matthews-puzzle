// How numbers are written where the player is.
//
// The game itself always works in one canonical spelling: "." for the decimal
// point, "," (or nothing) between thousands. Only what is shown is rewritten,
// and what the player types is read back into the canonical spelling.
import { useEffect, useState } from "react";
import type { Settings } from "./settings";
import { MARKED } from "./mark";

export type NumberStyle = { group: string; decimal: string; /** 12,34,567 */ indian?: boolean };

const NBSP = "\u00a0";
/** Also the fallback when the country is unknown. */
const DEFAULT: NumberStyle = { group: ",", decimal: "." };

const STYLES: [NumberStyle, string][] = [
  // 1.234.567,89
  [{ group: ".", decimal: "," }, "AD AO AR AW BA BE BO BR BQ CL CO CW DE DK DZ EC ES FO GL GR GW ID IS IT LU LY MA ME MK MR NL PY RO RS SI SR ST SX TL TN TR UY VE VN HR XK CV AZ CY MZ"],
  // 1 234 567,89
  [{ group: NBSP, decimal: "," }, "AL AM AT AX BF BG BI BJ BL BY CD CF CG CI CM CR CZ EE FI FR GA GE GF GP HU KG KZ LT LV MC MD MF MG ML MQ NC NE NO PF PL PM PT RE RU SE SJ SK SN TD TG TJ TM UA UZ WF YT ZA"],
  // 1’234’567.89
  [{ group: "\u2019", decimal: "." }, "CH LI"],
  // 12,34,567.89
  [{ group: ",", decimal: ".", indian: true }, "BD BT IN NP"],
];

export function styleFor(country: string | null | undefined): NumberStyle {
  if (!country) return DEFAULT;
  const code = country.toUpperCase();
  return STYLES.find(([, list]) => list.split(" ").includes(code))?.[0] ?? DEFAULT;
}

// One style at a time, set by the app before anything below it renders.
let style = DEFAULT;
export const setNumberStyle = (s: NumberStyle) => { style = s; };

const isDefault = () => style.group === "," && style.decimal === "." && !style.indian;

function group(whole: string) {
  // "023" is a padded counter, not twenty-three in need of a separator
  if (whole.length < 4 || whole.startsWith("0")) return whole;
  if (!style.indian) return whole.replace(/\B(?=(\d{3})+(?!\d))/g, style.group);
  return `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, style.group)}${style.group}${whole.slice(-3)}`;
}

/**
 * Canonical text, with every number in it written the local way.
 * `keepYears` leaves a bare 1000–2999 alone, for answers from the outside world.
 */
export function localize(text: string, keepYears = false): string {
  // the odd pieces are digits of another base, shown as written
  return text.split(MARKED).map((part, i) => (i % 2 ? part : localizeDecimal(part, keepYears))).join("");
}

export const decimalMark = () => style.decimal;

function localizeDecimal(text: string, keepYears: boolean): string {
  return text.replace(/\d+(?:[.,]\d+)*/g, (run) => {
    // lists such as "3,4" and dotted versions are not numbers: leave them be
    const m = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?$/.exec(run);
    if (!m) return run;
    if (keepYears && /^[12]\d{3}$/.test(run)) return run;
    return group(m[1].replace(/,/g, "")) + (m[2] ? style.decimal + m[2] : "");
  });
}

/** Text the player typed in their own convention, in the canonical spelling. */
export function canonical(text: string): string {
  if (isDefault()) return text;
  const g = style.group === NBSP ? "[\\u00a0\\u202f]" : style.group === "\u2019" ? "[\u2019']" : `\\${style.group}`;
  const d = `\\${style.decimal}`;
  const grouped = style.indian ? `\\d{1,2}(?:${g}\\d{2})*${g}\\d{3}` : `\\d{1,3}(?:${g}\\d{3})+`;
  const whole = new RegExp(`^(${grouped}|\\d+)(?:${d}(\\d+))?$`);
  return text.replace(/\d+(?:[.,'\u2019\u00a0\u202f]\d+)*/g, (run) => {
    const m = whole.exec(run);
    // not in the local shape (say "2.54" where commas are decimal): read as written
    return m ? m[1].replace(/\D/g, "") + (m[2] ? `.${m[2]}` : "") : run;
  });
}

// ---------------------------------------------------------- which country
const CACHE = "mp-country:";
const remembered = (key: string) => {
  try { return localStorage.getItem(CACHE + key); } catch { return null; }
};

/** ISO code of the country the player's set location is in, or null if unknown. */
export function useCountry(place: Settings["place"], spot: { lat: number; lon: number } | null): string | null {
  const chosen = typeof place === "string" ? undefined : place.country;
  // one decimal is about ten kilometres: enough for a country, and no more precise than needed
  const key = place !== "off" && !chosen && spot ? `${spot.lat.toFixed(1)},${spot.lon.toFixed(1)}` : null;
  const [found, setFound] = useState<{ key: string; code: string } | null>(null);

  useEffect(() => {
    if (!key || remembered(key)) return;
    const ctl = new AbortController();
    const [lat, lon] = key.split(",");
    fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=3&lat=${lat}&lon=${lon}`, { signal: ctl.signal })
      .then((res) => res.json())
      .then((data: { address?: { country_code?: string } }) => {
        const code = data.address?.country_code;
        if (!code) return;
        try { localStorage.setItem(CACHE + key, code); } catch { /* storage unavailable */ }
        setFound({ key, code });
      })
      .catch(() => { /* unknown: the fallback applies */ });
    return () => ctl.abort();
  }, [key]);

  if (chosen) return chosen;
  if (!key) return null;
  return remembered(key) ?? (found?.key === key ? found.code : null);
}
