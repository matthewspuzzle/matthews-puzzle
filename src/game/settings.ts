import type { Lang } from "./i18n";
import { DEFAULT_LOOK, type Look } from "./cosmetics";

export type Settings = {
  lang: Lang;
  sound: boolean;
  volume: number;
  music: boolean;
  musicVolume: number;
  walk: number;
  think: number;
  invert: boolean;
  /** Where the welcome-screen weather comes from: the device ("auto"), a chosen place, or nowhere. */
  place: "auto" | "off" | Place;
};
export type Place = { name: string; detail: string; lat: number; lon: number; /** ISO code, for the way numbers are written. */ country?: string };
export type Save = { settings: Settings; look: Look; unlocked: number; last?: number };

const KEY = "mp-save-v1";

export function load(): Save {
  const lang: Lang = /^zh\b.*(TW|HK|MO|Hant)/i.test(navigator.language) ? "zh" : "en";
  const base: Save = {
    settings: { lang, sound: true, volume: 6, music: true, musicVolume: 4, walk: 2, think: 2, invert: false, place: "auto" },
    look: DEFAULT_LOOK,
    unlocked: 1,
  };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s) return { settings: { ...base.settings, ...s.settings }, look: { ...base.look, ...s.look }, unlocked: s.unlocked ?? 1, last: s.last };
  } catch {
    /* storage unavailable */
  }
  return base;
}

export function store(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}
