import { useEffect, useState } from "react";
import { setMix, unlockAudio } from "./game/audio";
import { load, store, type Save, type Settings } from "./game/settings";
import { setUnit } from "./ui/drag";
import { setHands } from "./ui/hands";
import { clearRun, hasRun } from "./game/run";
import type { Mode } from "./game/shop";
import { useWeather } from "./game/weather";
import { setNumberStyle, styleFor, useCountry } from "./game/locale";
import { translate } from "./game/i18n";
import NightOwl, { useNightOwl } from "./ui/NightOwl";
import { Setup } from "./ui/Menus";
import Credits from "./ui/Credits";
import Caret from "./ui/Caret";
import Hotkeys from "./ui/Hotkeys";
import ShopScreen from "./screens/Shop";
import { inviteStranger } from "./game/shop";
import { Customize, Title } from "./screens/Front";

type Screen = { name: "title" } | { name: "customize" } | { name: "shop"; mode: Mode; attempt: number };
const RUN: Record<Mode, number> = { easy: 10, quirky: 11, mingle: 12 };

// The white arrow, pixel by pixel. A black rim is added around it, so it shows
// on white as well as on black.
const ARROW = ["O.......", "OO......", "OOO.....", "OOOO....", "OOOOO...", "OOOOOO..", "OOOOOOO.", "OOOOOOOO", "OO.OO...", "O...OO..", "....OO.."];
function cursor(r: number) {
  const w = ARROW[0].length + 2;
  const h = ARROW.length + 2;
  const solid = (x: number, y: number) => ARROW[y - 1]?.[x - 1] === "O";
  let black = "";
  let white = "";
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const cell = `M${x} ${y}h1v1h-1z`;
      if (solid(x, y)) white += cell;
      else if ([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => solid(x + dx, y + dy)))) black += cell;
    }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w * r}' height='${h * r}' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'><path d='${black}' fill='black'/><path d='${white}' fill='white'/></svg>`;
  // the hot spot stays on the tip of the white arrow, inside the new rim
  const hot = Math.round(r);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hot} ${hot}, default`;
}

// One game pixel is a whole number of device pixels, so art stays square.
function measure() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  // Text is never shrunk panel by panel, so a short or very narrow screen takes
  // a smaller game pixel for everything at once.
  const small = w < 380 || h < 700;
  const want = small && Math.min(w, h) < 600 ? 1 : Math.min(w, h) < 600 ? 1.5 : w >= 3400 && h >= 1800 ? 5 : w >= 2400 && h >= 1300 ? 4 : w >= 1800 && h >= 960 ? 3 : 2;
  const u = Math.max(1, want === 1 ? Math.round(dpr) : Math.floor(want * dpr + 0.01)) / dpr;
  setUnit(u);
  const root = document.documentElement.style;
  root.setProperty("--u", `${u}px`);
  // the cursor's pixel is the font's pixel too
  root.setProperty("--cursor", cursor(u));
  setHands(root, u);
  const wide = w / u >= 500 || (w > h * 1.2 && w / u >= 360);
  // a desktop: room to set things side by side instead of one long column
  const desk = w / u >= 560 && h / u >= 270 && w > h * 1.15;
  document.documentElement.classList.toggle("desk", desk);
  return { wide, labels: w / u >= 500, titled: w / u >= 470, tight: !wide || w / u < 610, desk };
}

export default function App() {
  const [save, setSave] = useState<Save>(load);
  const [screen, setScreen] = useState<Screen>({ name: "title" });
  const [modal, setModal] = useState<"setup" | "credits" | null>(null);
  const [layout, setLayout] = useState(measure);
  const { settings, look } = save;
  const lang = settings.lang;
  const sky = useWeather(settings.place);
  const [owl, setOwl] = useNightOwl();
  // set during render, so everything below is drawn in the same convention
  setNumberStyle(styleFor(useCountry(settings.place, sky.spot)));

  useEffect(() => store(save), [save]);
  // a few customers are thought up while the title is showing, so the first are ready
  useEffect(() => { inviteStranger(new AbortController().signal).catch(() => {}); }, []);
  useEffect(() => {
    setMix({ sfx: settings.volume / 10, sfxOn: settings.sound, music: settings.musicVolume / 10, musicOn: settings.music });
  }, [settings]);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.title = lang === "zh" ? "好手氣" : "I'm Feeling Lucky";
  }, [lang]);
  useEffect(() => {
    let width = window.innerWidth;
    const view = window.visualViewport;
    // the visible height, which an on-screen keyboard shrinks
    const visible = () => document.documentElement.style.setProperty("--vh", `${view && view.scale === 1 ? view.height : window.innerHeight}px`);
    const resize = () => {
      visible();
      const typing = document.activeElement?.matches("input, textarea");
      // and the box being typed in stays in sight above it
      if (typing) requestAnimationFrame(() => document.activeElement?.scrollIntoView({ block: "nearest" }));
      // a keyboard opening must not change the pixel size under the player's finger
      if (typing && window.innerWidth === width) return;
      width = window.innerWidth;
      setLayout(measure());
    };
    visible();
    window.addEventListener("resize", resize);
    view?.addEventListener("resize", visible);
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("resize", resize);
      view?.removeEventListener("resize", visible);
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  const change = (s: Partial<Settings>) => setSave((v) => ({ ...v, settings: { ...v.settings, ...s } }));
  const toTitle = () => setScreen({ name: "title" });
  const enter = (mode: Mode) => {
    if (mode !== "mingle") setSave((v) => ({ ...v, last: RUN[mode] }));
    setScreen({ name: "shop", mode, attempt: Date.now() });
  };
  const newGame = (mode: Mode) => {
    clearRun(RUN[mode]);
    enter(mode);
  };
  const last: Mode = save.last === RUN.quirky ? "quirky" : "easy";
  const resume = hasRun(RUN[last]) ? last : null;

  return (
    <div className={settings.invert ? "root negative" : "root"} onContextMenu={(e) => e.preventDefault()}>
      {/* nothing underneath can be reached while the owl is talking */}
      <div className="screens" inert={owl !== null}>
      {screen.name === "title" && (
        <Title
          lang={lang}
          look={look}
          resume={resume}
          weather={sky.weather}
          spot={sky.spot}
          negative={settings.invert}
          where={typeof settings.place === "string" ? translate(lang, "yourPlace") : settings.place.name}
          onResume={enter}
          onNew={newGame}
          onMingle={() => enter("mingle")}
          onCustomize={() => setScreen({ name: "customize" })}
          onSetup={() => setModal("setup")}
          onCredits={() => setModal("credits")}
        />
      )}
      {screen.name === "customize" && <Customize lang={lang} look={look} onChange={(l) => setSave((v) => ({ ...v, look: l }))} onDone={toTitle} />}
      {screen.name === "shop" && (
        <ShopScreen
          key={screen.attempt}
          mode={screen.mode}
          settings={settings}
          look={look}
          layout={layout}
          paused={modal !== null || owl !== null}
          onMenu={toTitle}
          onRestart={() => enter(screen.mode)}
          onSetup={() => setModal("setup")}
        />
      )}
      {modal === "credits" && <Credits lang={lang} onClose={() => setModal(null)} />}
      {modal === "setup" && <Setup settings={settings} onChange={change} onClose={() => setModal(null)} status={sky.status} onRetry={sky.retry} />}
      </div>
      {owl && <NightOwl lang={lang} state={owl} onState={setOwl} />}
      <Caret />
      <Hotkeys on={screen.name === "shop" && modal === null && owl === null} />
    </div>
  );
}
