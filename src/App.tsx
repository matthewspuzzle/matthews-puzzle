import { useEffect, useState } from "react";
import { setMix, unlockAudio } from "./game/audio";
import { LEVELS } from "./game/levels";
import { load, store, type Save, type Settings } from "./game/settings";
import { setUnit } from "./ui/drag";
import { Setup, Wiki } from "./ui/Menus";
import LevelScreen from "./screens/Level";
import { Customize, Splash, Title } from "./screens/Front";

type Screen =
  | { name: "title" }
  | { name: "customize" }
  | { name: "splash"; index: number; cleared?: { turns: number; steps: number } }
  | { name: "level"; index: number; attempt: number };

// One game pixel is a whole number of device pixels, so art stays square.
function measure() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const want = Math.min(w, h) < 600 ? 1.5 : w >= 1800 && h >= 960 ? 3 : 2;
  const u = Math.max(1, Math.floor(want * dpr + 0.01)) / dpr;
  setUnit(u);
  const root = document.documentElement.style;
  root.setProperty("--u", `${u}px`);
  const r = Math.max(1, Math.round(u));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${8 * r}' height='${12 * r}' viewBox='0 0 8 12' shape-rendering='crispEdges'><path d='M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H5v1h1v2H4V9H3V8H2v1H1v1H0z' fill='black'/><path d='M1 2h1v1h1v1h1v1h1v1h1v1H4v2h1v1H4V9H3V7H2v1H1z' fill='white'/><path d='M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H5v1h1v2H4V9H3V8H2v1H1v1H0zm1 2v6h1V7h1v2h1v1h1V9H4V7h2V6H5V5H4V4H3V3H2V2z' fill='white' fill-rule='evenodd'/></svg>`;
  root.setProperty("--cursor", `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0, default`);
  return { wide: w / u >= 440, titled: w / u >= 470 };
}

export default function App() {
  const [save, setSave] = useState<Save>(load);
  const [screen, setScreen] = useState<Screen>({ name: "title" });
  const [modal, setModal] = useState<"wiki" | "setup" | null>(null);
  const [layout, setLayout] = useState(measure);
  const { settings, look, unlocked } = save;
  const lang = settings.lang;

  useEffect(() => store(save), [save]);
  useEffect(() => {
    setMix({ sfx: settings.volume / 10, sfxOn: settings.sound, music: settings.musicVolume / 10, musicOn: settings.music });
  }, [settings]);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.title = lang === "zh" ? "馬修的謎題" : "Matthew's Puzzle";
  }, [lang]);
  useEffect(() => {
    const resize = () => setLayout(measure());
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  const change = (s: Partial<Settings>) => setSave((v) => ({ ...v, settings: { ...v.settings, ...s } }));
  const toTitle = () => setScreen({ name: "title" });
  const splash = (index: number) => setScreen({ name: "splash", index });
  const enter = (index: number) => setScreen({ name: "level", index, attempt: Date.now() });

  return (
    <div className={settings.invert ? "root negative" : "root"} onContextMenu={(e) => e.preventDefault()}>
      {screen.name === "title" && (
        <Title
          lang={lang}
          look={look}
          unlocked={Math.min(unlocked, LEVELS.length)}
          onStart={splash}
          onNew={() => splash(0)}
          onCustomize={() => setScreen({ name: "customize" })}
          onWiki={() => setModal("wiki")}
          onSetup={() => setModal("setup")}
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
          paused={modal !== null}
          onMenu={toTitle}
          onRestart={() => enter(screen.index)}
          onWiki={() => setModal("wiki")}
          onSetup={() => setModal("setup")}
          onWin={(stats) => {
            const next = screen.index + 1;
            setSave((v) => ({ ...v, unlocked: Math.max(v.unlocked, Math.min(next + 1, LEVELS.length)) }));
            setModal(null);
            setScreen({ name: "splash", index: next, cleared: stats });
          }}
        />
      )}
      {modal === "wiki" && <Wiki lang={lang} onClose={() => setModal(null)} />}
      {modal === "setup" && <Setup settings={settings} onChange={change} onClose={() => setModal(null)} />}
    </div>
  );
}
