import { useEffect, useState } from "react";
import { setMix, unlockAudio } from "./game/audio";
import { LEVELS } from "./game/levels";
import { load, store, type Save, type Settings } from "./game/settings";
import { setUnit } from "./ui/drag";
import { setHands } from "./ui/hands";
import { clearRun, hasRun } from "./game/run";
import { useWeather } from "./game/weather";
import { setNumberStyle, styleFor, useCountry } from "./game/locale";
import { translate } from "./game/i18n";
import NightOwl, { useNightOwl } from "./ui/NightOwl";
import { Setup } from "./ui/Menus";
import Credits from "./ui/Credits";
import Caret from "./ui/Caret";
import LevelScreen from "./screens/Level";
import { Customize, Splash, Title } from "./screens/Front";

type Screen =
  | { name: "title" }
  | { name: "customize" }
  | { name: "splash"; index: number; cleared?: { turns: number; steps: number } }
  | { name: "level"; index: number; attempt: number };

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
  return { wide, labels: w / u >= 500, titled: w / u >= 470, tight: !wide || w / u < 610 };
}

export default function App() {
  const [save, setSave] = useState<Save>(load);
  const [screen, setScreen] = useState<Screen>({ name: "title" });
  const [modal, setModal] = useState<"setup" | "credits" | null>(null);
  const [layout, setLayout] = useState(measure);
  const { settings, look, unlocked } = save;
  const lang = settings.lang;
  const sky = useWeather(settings.place);
  const [owl, setOwl] = useNightOwl();
  // set during render, so everything below is drawn in the same convention
  setNumberStyle(styleFor(useCountry(settings.place, sky.spot)));

  useEffect(() => store(save), [save]);
  useEffect(() => {
    setMix({ sfx: settings.volume / 10, sfxOn: settings.sound, music: settings.musicVolume / 10, musicOn: settings.music });
  }, [settings]);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.title = lang === "zh" ? "馬修的謎題" : "Matthew's Puzzle";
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
  const splash = (index: number) => setScreen({ name: "splash", index });
  const enter = (index: number) => {
    setSave((v) => ({ ...v, last: index }));
    setScreen({ name: "level", index, attempt: Date.now() });
  };
  const newCampaign = () => {
    LEVELS.forEach((_, i) => clearRun(i));
    setSave((v) => ({ ...v, last: 0 }));
    splash(0);
  };
  const last = Math.min(save.last ?? unlocked - 1, LEVELS.length - 1);
  const resume = unlocked > 1 || hasRun(last) ? last : null;

  return (
    <div className={settings.invert ? "root negative" : "root"} onContextMenu={(e) => e.preventDefault()}>
      {/* nothing underneath can be reached while the owl is talking */}
      <div className="screens" inert={owl !== null}>
      {screen.name === "title" && (
        <Title
          lang={lang}
          look={look}
          unlocked={Math.min(unlocked, LEVELS.length)}
          resume={resume}
          weather={sky.weather}
          spot={sky.spot}
          negative={settings.invert}
          where={typeof settings.place === "string" ? translate(lang, "yourPlace") : settings.place.name}
          onStart={splash}
          onNew={newCampaign}
          onCustomize={() => setScreen({ name: "customize" })}
          onSetup={() => setModal("setup")}
          onCredits={() => setModal("credits")}
        />
      )}
      {screen.name === "customize" && <Customize lang={lang} look={look} onChange={(l) => setSave((v) => ({ ...v, look: l }))} onDone={toTitle} />}
      {screen.name === "splash" && (
        <Splash key={screen.index} lang={lang} look={look} index={screen.index} cleared={screen.cleared} onEnter={() => enter(screen.index)} onTitle={toTitle} />
      )}
      {screen.name === "level" && (
        <LevelScreen
          key={screen.attempt}
          index={screen.index}
          settings={settings}
          look={look}
          layout={layout}
          paused={modal !== null || owl !== null}
          onMenu={toTitle}
          onRestart={() => enter(screen.index)}
          onSetup={() => setModal("setup")}
          onWin={(stats) => {
            const next = screen.index + 1;
            setSave((v) => ({ ...v, last: Math.min(next, LEVELS.length - 1), unlocked: Math.max(v.unlocked, Math.min(next + 1, LEVELS.length)) }));
            setModal(null);
            setScreen({ name: "splash", index: next, cleared: stats });
          }}
        />
      )}
      {modal === "credits" && <Credits lang={lang} onClose={() => setModal(null)} />}
      {modal === "setup" && <Setup settings={settings} onChange={change} onClose={() => setModal(null)} status={sky.status} onRetry={sky.retry} />}
      </div>
      {owl && <NightOwl lang={lang} state={owl} onState={setOwl} />}
      <Caret />
    </div>
  );
}
