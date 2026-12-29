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
};
export type Save = { settings: Settings; look: Look; unlocked: number };

const KEY = "mp-save-v1";

export function load(): Save {
  const lang: Lang = /^zh\b.*(TW|HK|MO|Hant)/i.test(navigator.language) ? "zh" : "en";
  const base: Save = {
    settings: { lang, sound: true, volume: 6, music: true, musicVolume: 4, walk: 2, think: 2, invert: false },
    look: DEFAULT_LOOK,
    unlocked: 1,
  };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s) return { settings: { ...base.settings, ...s.settings }, look: { ...base.look, ...s.look }, unlocked: s.unlocked ?? 1 };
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
