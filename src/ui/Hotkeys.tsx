// A key for every button in the shop. Settings and menus are left alone.
// Buttons with a fixed key carry data-key; the rest are numbered off as they
// appear, using two letters where one is not enough. ";" also labels the words.
// While typing in a box, hold Alt with the key.
import { useEffect } from "react";
import { isUnstyleKey } from "../game/unstyle";

// w, a, s and d walk
const POOL = [..."qertyuiopfghjklzxcvbnm1234567890"];

/** `n` labels, none of which begins another. */
function labels(n: number, taken: Set<string>): string[] {
  const free = POOL.filter((k) => !taken.has(k));
  if (n <= free.length) return free.slice(0, n);
  const prefixes = Math.min(free.length - 1, Math.ceil((n - free.length) / (POOL.length - 1)));
  const out = free.slice(0, free.length - prefixes);
  for (const p of free.slice(free.length - prefixes)) for (const k of POOL) out.push(p + k);
  return out.slice(0, n);
}

const shown = (el: HTMLElement) => el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled && !el.closest("[inert]");

/** The layers that can be reached now: the topmost panel, plus a ringing card. */
function scopes(): Element[] {
  const game = document.querySelector(".game");
  if (!game) return [];
  const top = game.querySelector(":scope > .end") ?? [...game.querySelectorAll(":scope > .veil, :scope > .book-veil")].pop() ?? game;
  const ring = game.querySelector(":scope > .ring");
  return ring && top !== ring ? [ring, top] : [top];
}

export default function Hotkeys({ on }: { on: boolean }) {
  useEffect(() => {
    // Ctrl+U belongs to the game, never to the browser's page source
    const guard = (e: KeyboardEvent) => isUnstyleKey(e) && e.preventDefault();
    window.addEventListener("keydown", guard);
    return () => window.removeEventListener("keydown", guard);
  }, []);
  useEffect(() => {
    if (!on) return;
    let words = false;
    let typedSoFar = "";
    let held: { key: string; el: HTMLElement } | null = null;
    let frame = 0;
    const map = new Map<string, HTMLElement>();

    const label = () => {
      frame = 0;
      const found: HTMLElement[] = [];
      for (const scope of scopes()) {
        const selector = `button${words ? "" : ":not(.word)"}`;
        for (const el of scope.querySelectorAll<HTMLElement>(selector)) {
          // the typewriter's keys are the real keyboard's; close buttons are Esc
          if (el.matches(".key, .key *, .slot:not(.full)") || el.closest("[data-nokey]") || !shown(el)) continue;
          if (el.closest(".window-bar")) { if (el.dataset.hk !== "Esc") el.dataset.hk = "Esc"; continue; }
          found.push(el);
        }
      }
      map.clear();
      const taken = new Set<string>();
      for (const el of found) {
        const k = el.dataset.key;
        if (k && !map.has(k)) { map.set(k, el); taken.add(k); }
      }
      const rest = found.filter((el) => !(el.dataset.key && map.get(el.dataset.key) === el));
      const next = labels(rest.length, taken);
      rest.forEach((el, i) => next[i] && map.set(next[i], el));
      const wanted = new Map([...map].map(([k, el]) => [el, k]));
      document.querySelectorAll<HTMLElement>(".game [data-hk]").forEach((el) => {
        if (!wanted.has(el) && el.dataset.hk !== "Esc") delete el.dataset.hk;
      });
      wanted.forEach((k, el) => { if (el.dataset.hk !== k) el.dataset.hk = k; });
    };
    const soon = () => { frame ||= requestAnimationFrame(label); };

    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      // the screen may have changed within this very frame
      if (frame) { cancelAnimationFrame(frame); label(); }
      const target = e.target as HTMLElement;
      const typing = target.matches?.("input, textarea");
      if (typing !== e.altKey) return;
      const code = /^(?:Key|Digit|Numpad)([A-Z0-9])$/.exec(e.code)?.[1];
      const key = (e.altKey && code ? code : e.key).toLowerCase();
      if (key === ";" || (e.altKey && e.code === "Semicolon")) { e.preventDefault(); words = !words; typedSoFar = ""; return label(); }
      if (key.length !== 1) return;
      const want = typedSoFar + key;
      const el = map.get(want);
      if (el) {
        e.preventDefault();
        e.stopPropagation();
        typedSoFar = "";
        if (!shown(el)) return;
        el.focus({ preventScroll: false });
        el.scrollIntoView({ block: "nearest" });
        // buttons that repeat while held listen to the pointer
        el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        held = { key: e.code, el };
      } else if ([...map.keys()].some((k) => k.length > 1 && k.startsWith(want))) {
        e.preventDefault();
        e.stopPropagation();
        typedSoFar = want;
      } else typedSoFar = "";
    };
    const release = (e: KeyboardEvent) => {
      if (!held || held.key !== e.code) return;
      const { el } = held;
      held = null;
      el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
      if (el.isConnected) el.click();
      soon();
    };

    const watch = new MutationObserver(soon);
    watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "class", "data-key"] });
    window.addEventListener("keydown", press, true);
    window.addEventListener("keyup", release, true);
    label();
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", press, true);
      window.removeEventListener("keyup", release, true);
      document.querySelectorAll<HTMLElement>("[data-hk]").forEach((el) => delete el.dataset.hk);
    };
  }, [on]);
  return null;
}
