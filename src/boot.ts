// The game is drawn behind the loading bar, which lifts only once the fonts are
// in and every panel has measured itself against this screen. It comes back
// whenever the screen changes size, so an old layout is never on show.
const FUSION = '12px "Fusion Pixel 12px Proportional TC"';
const BOLD = '700 12px "Puzzle Pixel Bold"';
/** How long the screen has to hold still before the bar lifts. */
const QUIET = 300;
/** Something that never stops moving must not hold the game back. */
const LIMIT = 2500;

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
// a tab in the background gets no animation frames, so never wait on one alone
const frame = () => Promise.race([new Promise((r) => requestAnimationFrame(r)), sleep(100)]);

/** The bar from index.html, kept to be put up again. */
let template: HTMLElement | null = null;
let changed = 0;
let settling = false;
let filled = 0;

function progress(done: number) {
  filled = done;
  const bar = document.getElementById("boot");
  bar?.setAttribute("aria-valuenow", String(done * 10));
  bar?.querySelectorAll("i").forEach((block, i) => block.classList.toggle("full", i < done));
}

/** Where everything that depends on the screen currently sits. */
function layout() {
  const boxes = [...document.querySelectorAll("#root .px-btn, #root .fit-in, #root .mapview canvas")].map((el) => {
    const r = el.getBoundingClientRect();
    return [r.x, r.y, r.width, r.height].map(Math.round).join();
  });
  return [window.innerWidth, window.innerHeight, window.devicePixelRatio, document.documentElement.style.getPropertyValue("--u"), ...boxes].join(";");
}

/** Fills the rest of the bar while the layout comes to rest, then lifts it. */
async function settle(from: number) {
  if (settling) return;
  settling = true;
  let last = "";
  let still = performance.now();
  for (;;) {
    await frame();
    await sleep(30);
    const now = performance.now();
    const next = layout();
    if (next !== last || !document.querySelector("#root > *")) {
      last = next;
      still = now;
    }
    // counted from the latest change of size as well as the latest movement
    const quiet = now - Math.max(still, changed);
    progress(Math.max(filled, from + Math.floor((10 - from) * Math.min(1, quiet / QUIET))));
    if (quiet >= QUIET || now - changed >= LIMIT) break;
  }
  await frame();
  document.getElementById("boot")?.remove();
  settling = false;
}

function cover() {
  changed = performance.now();
  if (document.getElementById("boot") || !template) return;
  document.documentElement.classList.toggle("boot-negative", !!document.querySelector(".root.negative"));
  document.body.append(template.cloneNode(true));
  progress(1);
}

function watch() {
  let size = { w: window.innerWidth, h: window.innerHeight, d: window.devicePixelRatio };
  let keyboard = false;
  // this runs before the browser paints at the new size
  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const d = window.devicePixelRatio;
    const sameWidth = w === size.w && d === size.d;
    // an on-screen keyboard coming or going leaves the layout alone
    if (sameWidth && document.activeElement?.matches("input, textarea")) {
      keyboard = true;
      return;
    }
    if (sameWidth && keyboard && h <= size.h) {
      keyboard = h < size.h;
      return;
    }
    keyboard = false;
    // nor is a phone's address bar sliding in or out a new screen
    if (sameWidth && window.matchMedia("(pointer: coarse)").matches && Math.abs(h - size.h) <= 120) return;
    if (sameWidth && h === size.h) return;
    size = { w, h, d };
    cover();
    void settle(1);
  });
  // a page brought back from history may be for a screen that has since changed
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    cover();
    void settle(1);
  });
}

export async function boot(start: () => void) {
  template = document.getElementById("boot")?.cloneNode(true) as HTMLElement | null;
  changed = performance.now();
  // the fonts come first; a resize meanwhile only restarts the wait below
  settling = true;
  watch();
  progress(1);
  await frame();
  let loaded = 1;
  const fonts = [[FUSION, "Aa0"], [FUSION, "中文謎題"], [FUSION, "\u2212\u2248"], ['16px "Alagard"', "Aa0"], [BOLD, "km0"]];
  const all = Promise.all(fonts.map(([font, sample]) => document.fonts.load(font, sample).catch(() => []).then(() => progress(++loaded))));
  // a font that never arrives must not hold the game back for good
  await Promise.race([all, sleep(8000)]);
  start();
  settling = false;
  changed = performance.now();
  await settle(Math.max(5, loaded));
}
